package fr.guerre1870.jeu;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/** Une version du jeu : la liste de ses fichiers, avec l'empreinte SHA-256 de chacun. */
final class Version {
    final int numero;
    final String nom;
    /** Plus ancien versionCode de l'application capable de lancer cette version. */
    final int application;
    final Map<String, String> fichiers = new HashMap<>();

    Version(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        numero = o.getInt("version");
        nom = o.getString("nom");
        application = o.getInt("application");
        JSONObject f = o.getJSONObject("fichiers");
        for (Iterator<String> i = f.keys(); i.hasNext(); ) {
            String chemin = i.next();
            String empreinte = f.getString(chemin);
            if (!empreinte.matches("[0-9a-f]{64}")) throw new JSONException("Empreinte : " + chemin);
            fichiers.put(chemin, empreinte);
        }
        if (!fichiers.containsKey("index.html")) throw new JSONException("index.html absent");
    }
}
