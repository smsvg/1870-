package fr.guerre1870.jeu;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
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
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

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
                            getAssets().open(chemin.substring(1)));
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
