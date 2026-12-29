package fr.guerre1870.jeu;

import org.json.JSONException;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.Set;

/**
 * Télécharge les nouvelles versions du jeu dans un dossier de l'application.
 * Seuls les fichiers modifiés sont téléchargés. Chacun est rangé sous son empreinte, et la liste
 * est écrite en dernier : une coupure ne laisse jamais une version incomplète.
 */
final class MiseAJour {
    static final String LISTE = "mise-a-jour.json";
    private static final int TAILLE_MAX = 32 << 20;

    private final File dossier;
    private final String source;
    private final Version livree;

    /**
     * @param source adresse du dépôt, terminée par « / »
     * @param livree version contenue dans l'APK
     */
    MiseAJour(File dossier, String source, Version livree) {
        this.dossier = dossier;
        this.source = source;
        this.livree = livree;
    }

    /** Version à jouer : la dernière téléchargée si elle est entière, sinon celle de l'APK. */
    Version courante() {
        try {
            Version v = new Version(texte(Files.readAllBytes(new File(dossier, LISTE).toPath())));
            if (v.numero <= livree.numero) return livree;
            for (String empreinte : v.fichiers.values()) if (!presente(empreinte)) return livree;
            return v;
        } catch (IOException | JSONException absente) {
            return livree;
        }
    }

    /** Fichier téléchargé, ou null s'il est identique à celui de l'APK ou inconnu. */
    File fichier(Version v, String chemin) {
        String empreinte = v.fichiers.get(chemin);
        if (empreinte == null || empreinte.equals(livree.fichiers.get(chemin))) return null;
        return new File(dossier, empreinte);
    }

    /** Lit la liste publiée. */
    Version publiee() throws IOException, JSONException {
        return new Version(texte(lire(source + LISTE)));
    }

    /** Télécharge ce qui manque, puis enregistre la version. */
    void telecharger(Version v) throws IOException, JSONException {
        Files.createDirectories(dossier.toPath());
        for (String chemin : v.fichiers.keySet()) {
            String empreinte = v.fichiers.get(chemin);
            if (fichier(v, chemin) == null || new File(dossier, empreinte).isFile()) continue;
            byte[] contenu = lire(source + "jeu/" + adresse(chemin));
            if (!empreinte(contenu).equals(empreinte)) throw new IOException("Fichier abîmé : " + chemin);
            ecrire(empreinte, contenu);
        }
        ecrire(LISTE, json(v).getBytes(StandardCharsets.UTF_8));
    }

    /** Efface les fichiers des anciennes versions. À appeler avant tout téléchargement. */
    void nettoyer(Version gardee) {
        Set<String> utiles = new HashSet<>(gardee.fichiers.values());
        if (gardee != livree) utiles.add(LISTE);
        File[] presents = dossier.listFiles();
        if (presents == null) return;
        for (File f : presents) if (!utiles.contains(f.getName())) f.delete();
    }

    private boolean presente(String empreinte) {
        return livree.fichiers.containsValue(empreinte) || new File(dossier, empreinte).isFile();
    }

    private void ecrire(String nom, byte[] contenu) throws IOException {
        File partiel = new File(dossier, nom + ".partiel");
        Files.write(partiel.toPath(), contenu);
        Files.move(partiel.toPath(), new File(dossier, nom).toPath(),
                StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    private static byte[] lire(String adresse) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(adresse).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException(c.getResponseCode() + " " + adresse);
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            try (InputStream i = c.getInputStream()) {
                byte[] b = new byte[16384];
                for (int n; (n = i.read(b)) > 0; ) {
                    o.write(b, 0, n);
                    if (o.size() > TAILLE_MAX) throw new IOException("Trop gros : " + adresse);
                }
            }
            return o.toByteArray();
        } finally {
            c.disconnect();
        }
    }

    private static String adresse(String chemin) throws IOException {
        return URLEncoder.encode(chemin, "UTF-8").replace("+", "%20").replace("%2F", "/");
    }

    private static String json(Version v) throws JSONException {
        return new org.json.JSONObject().put("version", v.numero).put("nom", v.nom)
                .put("application", v.application)
                .put("fichiers", new org.json.JSONObject(v.fichiers)).toString();
    }

    private static String texte(byte[] b) {
        return new String(b, StandardCharsets.UTF_8);
    }

    static String empreinte(byte[] b) {
        try {
            StringBuilder s = new StringBuilder();
            for (byte o : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", o));
            return s.toString();
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
