package fr.guerre1870.jeu;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Affiche le jeu, rangé dans les fichiers de l'application, en plein écran. */
public class MainActivity extends Activity {
    // Adresse réservée : les fichiers sont servis par l'application, jamais par le réseau.
    // Une vraie origine https est nécessaire aux sauvegardes et aux textures du relief.
    private static final String HOTE = "appassets.androidplatform.net";
    private static final String ACCUEIL = "https://" + HOTE + "/jeu/index.html";

    // Retour : ferme la fiche ouverte, sinon ouvre le menu, et quitte depuis l'accueil.
    private static final String RETOUR = "(function(){"
            + "var s=document.getElementById('sheet');"
            + "if(s&&!s.hidden){var b=s.querySelector('[data-close]');if(b)b.click();return 'ok';}"
            + "var c=document.body.classList;"
            + "if(c.contains('menu'))return 'quitter';"
            + "var m=document.getElementById(c.contains('camp')?'wmenu':'more');if(m)m.click();"
            + "return 'ok';})()";

    private static final String DEPOT = "https://raw.githubusercontent.com/smsvg/1870-/main/";
    private static final String TELECHARGER = "https://github.com/smsvg/1870-/releases/latest";
    private static final long ENTRE_DEUX_RECHERCHES = 60 * 60 * 1000;

    private final ExecutorService fond = Executors.newSingleThreadExecutor();
    private MiseAJour maj;
    /** Version affichée. Elle ne change qu'au chargement de la page. */
    private volatile Version version;
    private volatile long derniereRecherche;
    private boolean avertie;

    private FrameLayout cadre;
    private WebView web;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            // Occupe tout l'écran ; la marge de l'encoche est ajoutée plus bas.
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        cadre = new FrameLayout(this);
        cadre.setBackgroundColor(getColor(R.color.fond));
        if (Build.VERSION.SDK_INT >= 28) {
            // Le jeu reste à côté de l'encoche de l'écran.
            cadre.setOnApplyWindowInsetsListener((v, i) -> {
                DisplayCutout e = i.getDisplayCutout();
                if (e == null) v.setPadding(0, 0, 0, 0);
                else v.setPadding(e.getSafeInsetLeft(), e.getSafeInsetTop(),
                        e.getSafeInsetRight(), e.getSafeInsetBottom());
                return i.consumeDisplayCutout();
            });
        }
        setContentView(cadre);
        try (InputStream i = getAssets().open(MiseAJour.LISTE)) {
            maj = new MiseAJour(new File(getFilesDir(), "maj"), DEPOT, new Version(new String(octets(i), StandardCharsets.UTF_8)));
        } catch (IOException | JSONException e) {
            throw new IllegalStateException(e);
        }
        Version depart = maj.courante();
        version = depart;
        fond.execute(() -> maj.nettoyer(depart));
        creerWeb();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::retour);
        }
    }

    private void creerWeb() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fond));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings r = web.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setTextZoom(100);
        web.setWebViewClient(new Client());
        cadre.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(ACCUEIL);
    }

    @Override
    protected void onStart() {
        super.onStart();
        long t = SystemClock.elapsedRealtime();
        if (derniereRecherche != 0 && t - derniereRecherche < ENTRE_DEUX_RECHERCHES) return;
        derniereRecherche = t;
        fond.execute(this::chercher);
    }

    /** Cherche une nouvelle version sans gêner le jeu. */
    private void chercher() {
        try {
            Version v = maj.publiee();
            if (v.numero <= maj.courante().numero) return;
            if (v.application > BuildConfig.VERSION_CODE) {
                runOnUiThread(this::proposerApplication);
                return;
            }
            maj.telecharger(v);
            runOnUiThread(() -> installer(v));
        } catch (IOException | JSONException e) {
            // Sans réseau, ou publication en cours : on réessaiera plus tard.
            Log.i("Guerre1870", "Mise à jour remise à plus tard", e);
            derniereRecherche = 0;
        }
    }

    /** Depuis l'accueil, passe tout de suite à la nouvelle version. Sinon, au prochain démarrage. */
    private void installer(Version v) {
        if (isDestroyed()) return;
        web.evaluateJavascript("document.body.classList.contains('menu')", r -> {
            boolean accueil = "true".equals(r);
            if (accueil) {
                version = v;
                web.reload();
            }
            Toast.makeText(this, getString(accueil ? R.string.maj_faite : R.string.maj_prete, v.nom),
                    Toast.LENGTH_LONG).show();
        });
    }

    /** La nouvelle version du jeu a besoin d'une application plus récente. */
    private void proposerApplication() {
        if (isDestroyed() || avertie) return;
        avertie = true;
        new AlertDialog.Builder(this)
                .setMessage(R.string.maj_application)
                .setPositiveButton(R.string.telecharger, (d, b) -> {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(TELECHARGER)));
                    } catch (ActivityNotFoundException sansNavigateur) {
                        Log.i("Guerre1870", "Aucun navigateur", sansNavigateur);
                    }
                })
                .setNegativeButton(R.string.plus_tard, null)
                .show();
    }

    private void retour() {
        web.evaluateJavascript(RETOUR, r -> {
            if ("\"quitter\"".equals(r)) finish();
        });
    }

    /** Versions d'Android où le rappel de retour n'est pas utilisé. */
    @Override
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        retour();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        fond.shutdownNow();
        cadre.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean actif) {
        super.onWindowFocusChanged(actif);
        if (actif) pleinEcran();
    }

    @SuppressWarnings("deprecation")
    private void pleinEcran() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            String chemin = u.getPath();
            if (HOTE.equals(u.getHost()) && chemin != null && chemin.startsWith("/jeu/")) {
                try {
                    return new WebResourceResponse(type(chemin), "utf-8",
                            ouvrir(chemin.substring("/jeu/".length())));
                } catch (IOException absent) {
                    // Répond 404 ci-dessous.
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            return !HOTE.equals(q.getUrl().getHost());
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Android a repris la mémoire : on relance la page, la sauvegarde est gardée.
            cadre.removeView(v);
            v.destroy();
            creerWeb();
            return true;
        }
    }

    private InputStream ouvrir(String chemin) throws IOException {
        File f = maj.fichier(version, chemin);
        InputStream i = f != null ? new FileInputStream(f) : getAssets().open("jeu/" + chemin);
        return chemin.equals("index.html") ? page(i) : i;
    }

    /** Remplace les polices de Google par celles de l'application et retire le bouton de partage. */
    private static InputStream page(InputStream i) throws IOException {
        try (i) {
            String html = new String(octets(i), StandardCharsets.UTF_8)
                    .replaceAll("<link href=\"https://fonts\\.googleapis\\.com[^>]*>",
                            "<link href=\"polices/polices.css\" rel=\"stylesheet\">")
                    .replace("<claude-share></claude-share>", "");
            return new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8));
        }
    }

    private static byte[] octets(InputStream i) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
        return o.toByteArray();
    }

    private static String type(String chemin) {
        String e = chemin.substring(chemin.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "json": return "application/json";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            default: return "application/octet-stream";
        }
    }
}
