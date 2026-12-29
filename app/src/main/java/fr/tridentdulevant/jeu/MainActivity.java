package fr.tridentdulevant.jeu;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Affiche le jeu en plein écran, sans réseau, et propose les nouvelles versions publiées. */
public class MainActivity extends Activity {
    // Adresse réservée : les fichiers sont servis par l'application, jamais par le réseau.
    // Une vraie origine https est nécessaire aux sauvegardes et aux textures du relief.
    private static final String HOTE = "appassets.androidplatform.net";
    private static final String ACCUEIL = "https://" + HOTE + "/jeu/index.html";

    // Le jeu dit s'il a su revenir en arrière ; sinon on quitte.
    private static final String RETOUR = "self.RETOUR_APPLI?RETOUR_APPLI():'quitter'";

    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private Versions versions;
    private TextToSpeech voix;
    private volatile boolean voixPrete;
    private boolean occupe;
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
        versions = new Versions(this);
        voix = new TextToSpeech(getApplicationContext(), e -> {
            if (e == TextToSpeech.SUCCESS) voixPrete = voix.setLanguage(Locale.FRANCE) >= TextToSpeech.LANG_AVAILABLE;
        });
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
        creerWeb();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::retour);
        }
        if (etat == null) verifier(false);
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
        web.addJavascriptInterface(new Pont(), "TridentApp");
        web.setWebViewClient(new Client());
        cadre.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(ACCUEIL);
    }

    // ---------- mises à jour ----------

    /** Cherche une nouvelle version. En silence au démarrage, avec une réponse si le joueur l'a demandé. */
    private void verifier(boolean demande) {
        if (occupe) return;
        occupe = true;
        fil.execute(() -> {
            JSONObject f = null;
            long octets = 0;
            boolean joint = true;
            try {
                f = versions.chercher();
                if (f != null && f.getInt("version") > versions.active()) octets = versions.taille(f);
            } catch (IOException | JSONException e) {
                joint = false;
                f = null;
            }
            JSONObject fiche = f;
            long t = octets;
            boolean ok = joint;
            runOnUiThread(() -> {
                occupe = false;
                if (isFinishing() || isDestroyed()) return;
                if (fiche != null) proposer(fiche, t);
                else if (demande) dire(ok ? "Vous avez la dernière version." : "Mises à jour injoignables. Vérifiez la connexion.");
            });
        });
    }

    private void proposer(JSONObject f, long octets) {
        AlertDialog.Builder b = new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setNegativeButton("Plus tard", null);
        if (f.optInt("appli", 0) > BuildConfig.VERSION_CODE) {
            b.setTitle("Nouvelle application")
             .setMessage("Cette mise à jour demande de réinstaller l'APK par-dessus l'ancien. Vos parties sont gardées.")
             .setPositiveButton("Télécharger", (d, w) -> ouvrirLien("https://github.com/" + BuildConfig.DEPOT + "/raw/trident/apk/trident-du-levant.apk"));
        } else {
            String taille = octets < 100000 ? "moins de 0,1 Mo" : String.format(Locale.FRANCE, "%.1f Mo", octets / 1e6);
            b.setTitle("Version " + f.optInt("version") + " disponible")
             .setMessage(f.optString("notes") + "\n\nÀ télécharger : " + taille + ". Vos parties sont gardées.")
             .setPositiveButton("Mettre à jour", (d, w) -> installer(f));
        }
        b.show();
    }

    private void installer(JSONObject f) {
        if (occupe) return;
        occupe = true;
        ProgressBar barre = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        int m = (int) (24 * getResources().getDisplayMetrics().density);
        FrameLayout boite = new FrameLayout(this);
        boite.setPadding(m, m, m, m);
        boite.addView(barre);
        AlertDialog d = new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Téléchargement…").setView(boite).setCancelable(false).show();
        fil.execute(() -> {
            String faute = null;
            try {
                versions.installer(f, p -> runOnUiThread(() -> barre.setProgress(p)));
            } catch (IOException | JSONException e) {
                faute = e.getMessage();
            }
            String erreur = faute;
            runOnUiThread(() -> {
                occupe = false;
                if (isFinishing() || isDestroyed()) return;
                d.dismiss();
                if (erreur != null) {
                    dire("Mise à jour impossible (" + erreur + "). Le jeu garde sa version actuelle.");
                    return;
                }
                // La page enregistre la partie en cours avant de se fermer.
                web.evaluateJavascript("self.SAUVER_APPLI&&SAUVER_APPLI()", r -> {
                    versions.basculer();
                    cadre.removeView(web);
                    web.destroy();
                    creerWeb();
                    dire("Version " + versions.active() + " installée.");
                });
            });
        });
    }

    private void dire(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

    private void ouvrirLien(String u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)));
        } catch (ActivityNotFoundException sansNavigateur) {
            dire("Aucun navigateur pour ouvrir ce lien.");
        }
    }

    /** Ce que le jeu peut demander à l'application. */
    private class Pont {
        @JavascriptInterface public int version() { return versions.active(); }
        @JavascriptInterface public void demarre() { versions.demarree(); }
        @JavascriptInterface public void verifier() { runOnUiThread(() -> MainActivity.this.verifier(true)); }
        @JavascriptInterface public boolean voix() { return voixPrete; }
        @JavascriptInterface public void taire() { if (voixPrete) voix.stop(); }
        @JavascriptInterface public void parler(String t, float vitesse, float hauteur) {
            if (!voixPrete || t == null) return;
            voix.setSpeechRate(vitesse);
            voix.setPitch(hauteur);
            voix.speak(t.substring(0, Math.min(200, t.length())), TextToSpeech.QUEUE_FLUSH, null, "jeu");
        }
    }

    // ---------- écran ----------

    private void retour() {
        web.evaluateJavascript(RETOUR, r -> {
            android.util.Log.i("TridentRetour", String.valueOf(r));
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
        fil.shutdownNow();
        voix.shutdown();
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
                            versions.ouvrir(chemin.substring(5)));
                } catch (IOException absent) {
                    // Répond 404 ci-dessous.
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (HOTE.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) ouvrirLien(u.toString());
            return true;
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
