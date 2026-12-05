package it.condominiominimofacile.app;

import android.content.Context;
import android.util.Base64;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.*;
import java.net.URI;
import java.security.*;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.cert.CertificateFactory;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.*;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class CMFNativeIdentityTest {
 private static final URI ORIGIN=URI.create("https://127.0.0.1:18765/");
 private byte[] read(InputStream in) throws Exception{
  try(InputStream src=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int n;while((n=src.read(b))!=-1)out.write(b,0,n);return out.toByteArray();}
 }
 private static String enc(byte[] b){return Base64.encodeToString(b,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
 private String jwt(JSONObject fixture,String nonce) throws Exception{
  long now=System.currentTimeMillis()/1000;
  JSONObject header=new JSONObject().put("alg","RS256").put("kid","cmf-test-identity");
  JSONObject payload=new JSONObject().put("iss","https://accounts.google.com").put("aud",fixture.getString("audience")).put("sub",fixture.getString("subject")).put("nonce",nonce).put("iat",now).put("exp",now+300);
  String body=enc(header.toString().getBytes(StandardCharsets.UTF_8))+"."+enc(payload.toString().getBytes(StandardCharsets.UTF_8));
  PrivateKey key=KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Base64.decode(fixture.getString("signer"),Base64.DEFAULT)));
  Signature sig=Signature.getInstance("SHA256withRSA");sig.initSign(key);sig.update(body.getBytes(StandardCharsets.UTF_8));return body+"."+enc(sig.sign());
 }
 @Test public void actualNativeIdentitySessionToValidator() throws Exception{
  Context app=InstrumentationRegistry.getInstrumentation().getTargetContext(),tests=InstrumentationRegistry.getInstrumentation().getContext();
  JSONObject fixture=new JSONObject(new String(read(tests.getAssets().open("identity-fixture.json")),StandardCharsets.UTF_8));
  assertFalse(CMFGoogleCredentialProvider.configured());
  try{CMFGoogleCredentialProvider.createSession();fail("real authentication enabled");}catch(IllegalStateException expected){}
  KeyStore trust=KeyStore.getInstance(KeyStore.getDefaultType());trust.load(null);
  try(InputStream cert=tests.getAssets().open("tls.crt")){trust.setCertificateEntry("fixture",CertificateFactory.getInstance("X.509").generateCertificate(cert));}
  TrustManagerFactory tm=TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());tm.init(trust);
  SSLContext ssl=SSLContext.getInstance("TLS");ssl.init(null,tm.getTrustManagers(),null);
  CMFPlayHttpsTransport.ConnectionFactory connections=url->{HttpsURLConnection c=(HttpsURLConnection)url.openConnection();c.setSSLSocketFactory(ssl.getSocketFactory());return c;};
  CMFLicenseSession.Exchange exchange=(path,bearer,body)->path.startsWith("/identity/")?CMFPlayHttpsTransport.identity(ORIGIN,path,bearer,body,connections):new CMFPlayHttpsTransport(ORIGIN,bearer,connections).post(path,body);
  CMFLicenseSession identity=new CMFLicenseSession(exchange);
  long first=identity.start();CMFLicenseSession.Challenge wrong=identity.challenge(first);
  try{identity.complete(wrong,jwt(fixture,"wrong"));fail("wrong nonce accepted");}catch(IOException expected){}
  try{identity.complete(wrong,jwt(fixture,wrong.nonce));fail("nonce replay accepted");}catch(GeneralSecurityException expected){}
  identity.cancel(first);
  long second=identity.start();CMFLicenseSession.Challenge cancelled=identity.challenge(second);identity.invalidate();
  try{identity.complete(cancelled,jwt(fixture,cancelled.nonce));fail("stale login accepted");}catch(GeneralSecurityException expected){}
  CMFLicenseSession.Challenge challenge=identity.challenge(identity.start());
  CMFLicenseSession.Session session=identity.complete(challenge,jwt(fixture,challenge.nonce));
  assertTrue(identity.isCurrent(session));assertEquals(fixture.getString("owner"),session.owner);
  CMFOfflineEntitlement cache=new CMFOfflineEntitlement(app);
  CMFOfflineEntitlement.TRUSTED_RSA_SPKI=fixture.getString("issuer");
  CMFOfflineEntitlement.IdentityBinding binding=cache.bindIdentity(session.owner);
  CMFPlayProtocolClient validator=new CMFPlayProtocolClient(cache,identity.transport(session));
  assertEquals("purchased",validator.reconcile(session.owner,"purchased",fixture.getString("token")));
  assertTrue(validator.offlineActive(session.owner,fixture.getString("token")));
  // Reopen the native cache and identity with no persisted bearer.
  CMFOfflineEntitlement reopened=new CMFOfflineEntitlement(app);
  CMFOfflineEntitlement.IdentityBinding reopenedBinding=reopened.boundIdentity();
  assertNotNull(reopenedBinding);assertEquals(session.owner,reopenedBinding.owner);
  assertTrue(reopened.boundActive(reopenedBinding));
  assertEquals("purchased",reopened.observeBound(reopenedBinding,"unavailable",null));
  assertEquals("purchased",reopened.observeBound(reopenedBinding,"purchased",fixture.getString("token")));
  android.content.SharedPreferences prefs=app.getSharedPreferences("cmf-commercial-entitlement-v1",Context.MODE_PRIVATE);
  String sealed=prefs.getString("identity","");
  assertFalse(sealed.contains(session.owner));assertFalse(sealed.contains(session.bearer));assertFalse(prefs.getAll().toString().contains(session.bearer));
  // Altered marker does not grant PRO.
  assertTrue(prefs.edit().putString("identity","invalid").commit());assertNull(reopened.boundIdentity());assertFalse(reopened.boundActive(reopenedBinding));
  assertTrue(prefs.edit().putString("identity",sealed).commit());assertTrue(reopened.boundActive(reopenedBinding));
  // Pending/none are authoritative and do not resurrect offline.
  assertEquals("pending",reopened.observeBound(reopenedBinding,"pending",null));
  assertEquals("unavailable",reopened.observeBound(reopenedBinding,"unavailable",null));
  assertEquals("purchased",validator.reconcile(session.owner,"purchased",fixture.getString("token")));
  // Logout deletes the independent identity key. Replaying a previous ciphertext
  // is rejected even though the underlying signed lease remains in storage.
  reopened.forgetIdentity();assertNull(new CMFOfflineEntitlement(app).boundIdentity());
  assertTrue(prefs.edit().putString("identity",sealed).commit());
  assertNull(new CMFOfflineEntitlement(app).boundIdentity());
  assertFalse(cache.boundActive(binding));
  CMFLicenseSession.Session old=identity.invalidate();identity.revoke(old);assertNull(identity.current());
  try{identity.transport(session).post("/challenge",new JSONObject());fail("logged out session accepted");}catch(GeneralSecurityException expected){}
  try{exchange.post("/challenge",old.bearer,new JSONObject());fail("remote logout not effective");}catch(IOException expected){}
  // Reauth with same synthetic subject; no credentials persisted by the identity controller.
  CMFLicenseSession.Challenge next=identity.challenge(identity.start());
  CMFLicenseSession.Session restored=identity.complete(next,jwt(fixture,next.nonce));
  assertEquals(session.owner,restored.owner);assertNotEquals(session.bearer,restored.bearer);
  CMFOfflineEntitlement.IdentityBinding newBinding=cache.bindIdentity(restored.owner);assertFalse(cache.boundActive(newBinding));
  assertEquals("purchased",new CMFPlayProtocolClient(cache,identity.transport(restored)).reconcile(restored.owner,"purchased",fixture.getString("token")));
  assertTrue(cache.boundActive(newBinding));assertFalse(cache.bindingCurrent(binding));
  CMFOfflineEntitlement.IdentityBinding other=cache.bindIdentity(new String(new char[64]).replace('\0','b'));
  assertFalse(cache.boundActive(other));assertFalse(cache.bindingCurrent(newBinding));
  cache.forgetIdentity();
 }
 @Test public void serverClockOffsetDoesNotExtendNonceLifetime() throws Exception{
  final long[] time={1700000000000L,1000L};
  CMFLicenseSession.Clock clock=new CMFLicenseSession.Clock(){public long wall(){return time[0];}public long elapsed(){return time[1];}};
  String nonce=new String(new char[43]).replace('\0','n'),owner=new String(new char[64]).replace('\0','a'),bearer=new String(new char[43]).replace('\0','b');
  CMFLicenseSession identity=new CMFLicenseSession((path,b,body)->{
   long server=time[0]+15000L;
   if(path.equals("/identity/nonce")){time[1]+=500;return new JSONObject().put("nonce",nonce).put("serverTime",server).put("expires",server+120000L);}
   if(path.equals("/identity/exchange")){time[1]+=100;return new JSONObject().put("owner",owner).put("bearer",bearer).put("serverTime",server).put("expires",server+300000L);}
   throw new AssertionError("unexpected network");
  },clock);
  CMFLicenseSession.Challenge c=identity.challenge(identity.start());
  assertEquals(121000L,c.deadline);
  time[1]+=119500L;
  try{identity.complete(c,"a.b.c");fail("expired nonce accepted");}catch(GeneralSecurityException expected){}
  CMFLicenseSession.Challenge valid=identity.challenge(identity.start());
  CMFLicenseSession.Session accepted=identity.complete(valid,"a.b.c");
  assertEquals(time[1]+299900L,accepted.deadline);
  time[1]+=299900L;assertNull(identity.current());
  CMFLicenseSession bad=new CMFLicenseSession((p,b,d)->new JSONObject().put("nonce",nonce).put("serverTime",time[0]).put("expires",time[0]+120001L),clock);
  try{bad.challenge(bad.start());fail("oversized TTL accepted");}catch(GeneralSecurityException expected){}
 }
 @Test public void sessionExpiryUsesMonotonicClockAndStaleResultsCannotAuthorize() throws Exception{
  final long[] time={1700000000000L,1000L};
  CMFLicenseSession.Clock clock=new CMFLicenseSession.Clock(){public long wall(){return time[0];}public long elapsed(){return time[1];}};
  String nonce=new String(new char[43]).replace('\0','n'),owner=new String(new char[64]).replace('\0','a'),bearer=new String(new char[43]).replace('\0','b');
  CMFLicenseSession identity=new CMFLicenseSession((path,b,body)->{
   if(path.equals("/identity/nonce"))return new JSONObject().put("nonce",nonce).put("expires",time[0]+120000).put("serverTime",time[0]);
   if(path.equals("/identity/exchange"))return new JSONObject().put("owner",owner).put("bearer",bearer).put("expires",time[0]+300000).put("serverTime",time[0]);
   throw new AssertionError("unexpected network");
  },clock);
  CMFLicenseSession.Challenge c=identity.challenge(identity.start());
  CMFLicenseSession.Session session=identity.complete(c,"a.b.c");
  time[1]+=300000;time[0]-=60000;
  assertNull(identity.current());assertFalse(identity.isCurrent(session));
  try{identity.transport(session).post("/challenge",new JSONObject());fail("expired session accepted");}catch(GeneralSecurityException expected){}
 }
}
