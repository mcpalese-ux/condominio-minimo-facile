package it.condominiominimofacile.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.security.*;
import java.nio.charset.StandardCharsets;
import static org.junit.Assert.*;

// Only copied into the disposable CI-generated Android instrumentation project.
// It never ships in the main source set or a commercial artifact.
@RunWith(AndroidJUnit4.class)
public class CMFOfflineEntitlementTest {
    private static final String OWNER = new String(new char[64]).replace('\0', 'a');
    private static final String TOKEN = new String(new char[64]).replace('\0', 'b');
    private static final long AGE = 604800000L;
    private static String b64(byte[] b) {
        return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP);
    }
    private static String lease(KeyPair issuer, String device, String owner, String status,
                                long seq, long issued) throws Exception {
        byte[] body = new JSONObject().put("v",1).put("iss","cmf-play")
            .put("package","it.condominiominimofacile.app").put("product","cmf_pro_lifetime")
            .put("owner",owner).put("device",device).put("tokenHash",TOKEN)
            .put("seq",seq).put("status",status).put("iat",issued).put("exp",issued+AGE)
            .put("jti",java.util.UUID.randomUUID().toString()).toString().getBytes(StandardCharsets.UTF_8);
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initSign(issuer.getPrivate());s.update(body);
        return b64(body)+"."+b64(s.sign());
    }
    private interface Checked { void run() throws Exception; }
    private static void rejects(Checked op) throws Exception {
        try { op.run(); fail("expected fail-closed rejection"); }
        catch (GeneralSecurityException expected) { /* expected */ }
    }

    @Test public void signedLeaseCacheRejectsTamperReplayAndRevocation() throws Exception {
        Context c=InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertTrue((c.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0);
        SharedPreferences prefs=c.getSharedPreferences("cmf-commercial-entitlement-v1",Context.MODE_PRIVATE);
        assertFalse("must use fresh emulator, not existing data",prefs.contains("sealed"));
        CMFOfflineEntitlement cache=new CMFOfflineEntitlement(c);
        assertFalse(cache.active()); // empty production anchor before fixture injection
        KeyPairGenerator gen=KeyPairGenerator.getInstance("RSA");gen.initialize(2048);
        KeyPair issuer=gen.generateKeyPair(),wrong=gen.generateKeyPair();
        CMFOfflineEntitlement.TRUSTED_RSA_SPKI=Base64.encodeToString(issuer.getPublic().getEncoded(),Base64.NO_WRAP);
        String device=cache.deviceId();assertEquals(64,device.length());
        byte[] challenge="synthetic-only-device-challenge-2026".getBytes(StandardCharsets.UTF_8);
        Signature proof=Signature.getInstance("SHA256withECDSA");
        proof.initVerify(KeyFactory.getInstance("EC").generatePublic(new java.security.spec.X509EncodedKeySpec(cache.publicDeviceKey())));
        proof.update(challenge);assertTrue(proof.verify(cache.proveDevice(challenge)));
        long now=System.currentTimeMillis();
        String purchased=lease(issuer,device,OWNER,"purchased",1,now);
        rejects(()->cache.accept(lease(wrong,device,OWNER,"purchased",1,now),OWNER));
        rejects(()->cache.accept(lease(issuer,OWNER,OWNER,"purchased",1,now),OWNER));
        rejects(()->cache.accept(lease(issuer,device,OWNER,"purchased",1,now-AGE-1000),OWNER));
        rejects(()->cache.accept(purchased,TOKEN));
        cache.accept(purchased,OWNER);assertTrue(cache.active());
        CMFOfflineEntitlement reopened=new CMFOfflineEntitlement(c);
        assertTrue(reopened.active());
        rejects(()->reopened.accept(purchased,OWNER));
        String sealed=prefs.getString("sealed","");
        assertFalse(sealed.contains(purchased));
        assertTrue(prefs.edit().putString("sealed","AAAA.AAAA").commit());
        assertFalse(reopened.active());
        assertTrue(prefs.edit().putString("sealed",sealed).commit());
        assertTrue(reopened.active());
        String revoked=lease(issuer,device,OWNER,"revoked",2,now);
        reopened.accept(revoked,OWNER);assertFalse(reopened.active());
        assertFalse(new CMFOfflineEntitlement(c).active());
        rejects(()->reopened.accept(lease(issuer,device,OWNER,"purchased",3,now),OWNER));
        assertFalse(reopened.active());
    }
}
