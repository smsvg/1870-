package fr.tridentdulevant.jeu;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Iterator;

/** Versions du jeu : celle de l'application, et celles téléchargées ensuite depuis le dépôt. */
final class Versions {
    interface Avance { void a(int pourcent); }

    private static final String BRUT = "https://raw.githubusercontent.com/" + BuildConfig.DEPOT + "/";
    private static final String CHEMIN = "[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*(\\.[A-Za-z0-9_-]+)+";

    private final Context ctx;
    private final SharedPreferences memo;
    private final File racine;
    private final int incluse;
    private int active;

    Versions(Context c) {
        ctx = c.getApplicationContext();
        memo = ctx.getSharedPreferences("versions", Context.MODE_PRIVATE);
        racine = new File(ctx.getNoBackupFilesDir(), "versions");
        int n = 0;
        try (InputStream i = ctx.getAssets().open("version.json")) {
            n = new JSONObject(texte(i, 1 << 20)).getInt("version");
        } catch (IOException | JSONException absente) {
            // Reste à 0 : toute version publiée sera proposée.
        }
        incluse = n;
        choisir();
    }

    /** Prend la version téléchargée si elle est plus récente et a déjà démarré, sinon celle de l'application. */
    private void choisir() {
        int v = memo.getInt("active", 0);
        if (v > incluse && dossier(v).isDirectory()) {
            int essais = memo.getInt("essais", 0);
            if (essais < 4) {
                memo.edit().putInt("essais", essais + 1).commit();
                active = v;
                nettoyer();
                return;
            }
            // Quatre démarrages ratés de suite : cette version est écartée.
            memo.edit().putInt("refusee", v).putInt("active", 0).putInt("essais", 0).commit();
        }
        active = incluse;
        nettoyer();
    }

    int active() { return active; }

    /** Appelé par le jeu quand il a fini de démarrer. */
    void demarree() { memo.edit().putInt("essais", 0).apply(); }

    InputStream ouvrir(String chemin) throws IOException {
        if (!chemin.matches(CHEMIN)) throw new IOException("chemin refusé");
        return active > incluse
                ? new FileInputStream(new File(dossier(active), chemin))
                : ctx.getAssets().open("jeu/" + chemin);
    }

    /** Lit la fiche publiée. Rend null s'il n'y a rien de nouveau. */
    JSONObject chercher() throws IOException, JSONException {
        JSONObject f = new JSONObject(new String(
                telecharger(BRUT + "trident/maj/version.json?t=" + System.currentTimeMillis() / 60000, 1 << 20),
                StandardCharsets.UTF_8));
        int v = f.getInt("version");
        boolean jeu = v > active && v != memo.getInt("refusee", 0);
        boolean appli = f.optInt("appli", 0) > BuildConfig.VERSION_CODE;
        return jeu || appli ? f : null;
    }

    /** Taille à télécharger, en octets : seuls les fichiers modifiés comptent. */
    long taille(JSONObject f) throws JSONException {
        long t = 0;
        JSONObject l = f.getJSONObject("fichiers");
        for (Iterator<String> k = l.keys(); k.hasNext(); ) {
            String nom = k.next();
            JSONArray q = l.getJSONArray(nom);
            if (dejaLa(nom, q.getString(0)) == null) t += q.getLong(1);
        }
        return t;
    }

    /** Prépare la nouvelle version à côté de l'ancienne, puis bascule quand tout est vérifié. */
    void installer(JSONObject f, Avance av) throws IOException, JSONException {
        int v = f.getInt("version");
        String origine = f.getString("commit");
        if (!origine.matches("[0-9a-f]{40}")) throw new IOException("fiche illisible");
        File tmp = new File(racine, "tmp");
        effacer(tmp);
        long total = Math.max(1, taille(f)), fait = 0;
        JSONObject l = f.getJSONObject("fichiers");
        if (!l.has("index.html")) throw new IOException("fiche incomplète");
        for (Iterator<String> k = l.keys(); k.hasNext(); ) {
            String nom = k.next();
            if (!nom.matches(CHEMIN)) throw new IOException("nom refusé : " + nom);
            JSONArray q = l.getJSONArray(nom);
            String somme = q.getString(0);
            byte[] b = dejaLa(nom, somme);
            if (b == null) {
                b = telecharger(BRUT + origine + "/jeu/" + nom, 30 << 20);
                if (!somme.equals(sha(b))) throw new IOException("fichier abîmé : " + nom);
                fait += b.length;
                av.a((int) Math.min(100, fait * 100 / total));
            }
            File s = new File(tmp, nom);
            File parent = s.getParentFile();
            if (parent != null && !parent.isDirectory() && !parent.mkdirs()) throw new IOException("mémoire du téléphone");
            try (FileOutputStream o = new FileOutputStream(s)) {
                o.write(b);
                o.getFD().sync();
            }
        }
        File fin = dossier(v);
        effacer(fin);
        if (!tmp.renameTo(fin)) throw new IOException("mémoire du téléphone");
        memo.edit().putInt("active", v).putInt("essais", 0).commit();
    }

    /** À appeler avant de recharger la page. */
    void basculer() { choisir(); }

    private byte[] dejaLa(String nom, String somme) {
        try (InputStream i = ouvrir(nom)) {
            byte[] b = lire(i, 30 << 20);
            return somme.equals(sha(b)) ? b : null;
        } catch (IOException absent) {
            return null;
        }
    }

    private File dossier(int v) { return new File(racine, "v" + v); }

    private void nettoyer() {
        File[] l = racine.listFiles();
        if (l == null) return;
        for (File f : l) if (!f.getName().equals("v" + active)) effacer(f);
    }

    private static void effacer(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File e : l) effacer(e);
        f.delete();
    }

    private static byte[] telecharger(String adresse, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(adresse).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(25000);
        c.setInstanceFollowRedirects(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("réponse " + c.getResponseCode());
            try (InputStream i = c.getInputStream()) { return lire(i, max); }
        } finally {
            c.disconnect();
        }
    }

    private static byte[] lire(InputStream i, int max) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] t = new byte[65536];
        for (int n; (n = i.read(t)) > 0; ) {
            o.write(t, 0, n);
            if (o.size() > max) throw new IOException("fichier trop gros");
        }
        return o.toByteArray();
    }

    private static String texte(InputStream i, int max) throws IOException {
        return new String(lire(i, max), StandardCharsets.UTF_8);
    }

    private static String sha(byte[] b) throws IOException {
        try {
            StringBuilder s = new StringBuilder();
            for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) {
                s.append(Character.forDigit(x >> 4 & 15, 16)).append(Character.forDigit(x & 15, 16));
            }
            return s.toString();
        } catch (GeneralSecurityException e) {
            throw new IOException(e);
        }
    }
}
