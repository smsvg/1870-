package fr.guerre1870.jeu;

import static org.junit.Assert.*;

import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.File;
import java.io.IOException;
import java.net.InetAddress;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import okhttp3.mockwebserver.Dispatcher;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import okio.Buffer;

public class MiseAJourTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final Map<String, byte[]> site = new HashMap<>();
    private final List<String> demandes = new ArrayList<>();
    private MockWebServer serveur;
    private MiseAJour maj;
    private Version livree;

    @Before public void ouvrir() throws Exception {
        serveur = new MockWebServer();
        serveur.setDispatcher(new Dispatcher() {
            @Override public MockResponse dispatch(RecordedRequest r) {
                String p = r.getRequestUrl().uri().getPath();
                demandes.add(p);
                byte[] b = site.get(p);
                return b == null ? new MockResponse().setResponseCode(404)
                        : new MockResponse().setBody(new Buffer().write(b));
            }
        });
        serveur.start(InetAddress.getByName("127.0.0.1"), 0);
        livree = version(1, "index.html", "accueil", "a.js", "a1", "img/b c.webp", "b1");
        maj = nouvelle();
    }

    @After public void fermer() throws IOException { serveur.shutdown(); }

    private MiseAJour nouvelle() {
        return new MiseAJour(new File(tmp.getRoot(), "maj"),
                "http://127.0.0.1:" + serveur.getPort() + "/", livree);
    }

    private Version version(int n, String... f) throws Exception {
        JSONObject o = new JSONObject();
        for (int i = 0; i < f.length; i += 2) {
            o.put(f[i], MiseAJour.empreinte(f[i + 1].getBytes()));
            site.put("/jeu/" + f[i], f[i + 1].getBytes());
        }
        String j = new JSONObject().put("version", n).put("nom", "v" + n).put("application", 1)
                .put("fichiers", o).toString();
        site.put("/mise-a-jour.json", j.getBytes());
        return new Version(j);
    }

    private String lu(Version v, String chemin) throws IOException {
        return new String(Files.readAllBytes(maj.fichier(v, chemin).toPath()));
    }

    @Test public void sansTelechargementOnJoueLaVersionDeLApk() {
        assertSame(livree, maj.courante());
        assertNull(maj.fichier(livree, "a.js"));
    }

    @Test public void neTelechargeQueLesFichiersModifies() throws Exception {
        version(2, "index.html", "accueil", "a.js", "a2", "img/b c.webp", "b2", "neuf.js", "n");
        maj.telecharger(maj.publiee());
        Version v = nouvelle().courante();
        assertEquals(2, v.numero);
        assertEquals("a2", lu(v, "a.js"));
        assertEquals("b2", lu(v, "img/b c.webp"));
        assertEquals("n", lu(v, "neuf.js"));
        assertNull(maj.fichier(v, "index.html"));
        assertFalse(demandes.contains("/jeu/index.html"));
    }

    @Test public void unFichierAbimeOuAbsentGardeLAncienneVersion() throws Exception {
        version(2, "index.html", "accueil", "a.js", "a2", "img/b c.webp", "b2");
        site.put("/jeu/a.js", "coupé".getBytes());
        Version p = maj.publiee();
        assertThrows(IOException.class, () -> maj.telecharger(p));
        assertSame(livree, maj.courante());
        site.remove("/jeu/a.js");
        assertThrows(IOException.class, () -> maj.telecharger(p));
        assertSame(livree, maj.courante());
        site.put("/jeu/a.js", "a2".getBytes());
        maj.telecharger(p);
        assertEquals(2, maj.courante().numero);
    }

    @Test public void unFichierEffaceRamenALaVersionDeLApk() throws Exception {
        version(2, "index.html", "accueil", "a.js", "a2");
        maj.telecharger(maj.publiee());
        assertTrue(maj.fichier(maj.courante(), "a.js").delete());
        assertSame(livree, maj.courante());
    }

    @Test public void unApkPlusRecentRemplaceLeTelechargement() throws Exception {
        version(2, "index.html", "accueil", "a.js", "a2");
        maj.telecharger(maj.publiee());
        livree = version(3, "index.html", "accueil", "a.js", "a3");
        maj = nouvelle();
        assertSame(livree, maj.courante());
        maj.nettoyer(livree);
        assertEquals(0, new File(tmp.getRoot(), "maj").list().length);
    }

    @Test public void leNettoyageGardeLaVersionJouee() throws Exception {
        version(2, "index.html", "accueil", "a.js", "a2");
        maj.telecharger(maj.publiee());
        version(3, "index.html", "accueil", "a.js", "a3");
        maj.telecharger(maj.publiee());
        Version v = maj.courante();
        maj.nettoyer(v);
        assertEquals(3, maj.courante().numero);
        assertEquals("a3", lu(maj.courante(), "a.js"));
        assertEquals(2, new File(tmp.getRoot(), "maj").list().length);
    }

    @Test public void uneListeInvalideEstRefusee() {
        site.put("/mise-a-jour.json", "<html>".getBytes());
        assertThrows(Exception.class, () -> maj.publiee());
        site.put("/mise-a-jour.json", ("{\"version\":2,\"nom\":\"x\",\"application\":1,"
                + "\"fichiers\":{\"index.html\":\"../../x\"}}").getBytes());
        assertThrows(Exception.class, () -> maj.publiee());
    }
}
