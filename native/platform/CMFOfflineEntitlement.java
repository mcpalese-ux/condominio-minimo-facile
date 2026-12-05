package it.condominiominimofacile.app;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONObject;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.nio.charset.StandardCharsets;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

/** Commercial-only storage. No test keys, endpoint or trust anchor shipped. */
final class CMFOfflineEntitlement {
 private static final String PRODUCT="cmf_pro_lifetime", PACKAGE="it.condominiominimofacile.app";
 private static final String ID_KEY="cmf-commercial-device-v1", CACHE_KEY="cmf-commercial-cache-v1", IDENTITY_KEY="cmf-commercial-identity-v1";
 private static final String IDENTITY_AAD=PACKAGE+"\ncmf-license-identity-v1";
 private boolean identityBlocked=false;
 private static final long MAX_AGE=604800000L, SKEW=120000L;
 // Set only from a reviewed release configuration; never accept keys from JavaScript or receipts.
 private static final String TRUSTED_RSA_SPKI="";
 private final Context context;
 private final SharedPreferences prefs;
 CMFOfflineEntitlement(Context context){this.context=context.getApplicationContext();prefs=this.context.getSharedPreferences("cmf-commercial-entitlement-v1",Context.MODE_PRIVATE);}
 private KeyStore keyStore() throws Exception {KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);return k;}
 private synchronized KeyPair deviceKey() throws Exception {
  KeyStore k=keyStore();
  if(!k.containsAlias(ID_KEY)){
   KeyPairGenerator g=KeyPairGenerator.getInstance("EC","AndroidKeyStore");
   g.initialize(new KeyGenParameterSpec.Builder(ID_KEY,KeyProperties.PURPOSE_SIGN|KeyProperties.PURPOSE_VERIFY).setDigests(KeyProperties.DIGEST_SHA256).setAlgorithmParameterSpec(new java.security.spec.ECGenParameterSpec("secp256r1")).build());g.generateKeyPair();k=keyStore();
  }
  return new KeyPair(k.getCertificate(ID_KEY).getPublicKey(),(PrivateKey)k.getKey(ID_KEY,null));
 }
 private static String hex(byte[] data){StringBuilder s=new StringBuilder();for(byte b:data)s.append(String.format(java.util.Locale.ROOT,"%02x",b&255));return s.toString();}
 synchronized String deviceId() throws Exception{return hex(MessageDigest.getInstance("SHA-256").digest(deviceKey().getPublic().getEncoded()));}
 synchronized byte[] publicDeviceKey() throws Exception{return deviceKey().getPublic().getEncoded();}
 synchronized byte[] proveDevice(byte[] challenge) throws Exception {
  if(challenge==null||challenge.length<32||challenge.length>256)throw new GeneralSecurityException("invalid challenge");
  Signature s=Signature.getInstance("SHA256withECDSA");s.initSign(deviceKey().getPrivate());s.update(challenge);return s.sign();
 }
 private SecretKey cacheKey(boolean create) throws Exception{return sealedKey(CACHE_KEY,create);}
 private SecretKey sealedKey(String alias,boolean create) throws Exception{
  KeyStore k=keyStore();
  if(!k.containsAlias(alias)){
   if(!create)throw new GeneralSecurityException("cache key missing");
   KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
   g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());g.generateKey();k=keyStore();
  }
  return (SecretKey)k.getKey(alias,null);
 }
 private int boot(){return Settings.Global.getInt(context.getContentResolver(),Settings.Global.BOOT_COUNT,-1);}
 private static byte[] decode(String value){return Base64.decode(value,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
 private static String encode(byte[] value){return Base64.encodeToString(value,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
 private JSONObject read() throws Exception {return unseal(prefs.getString("sealed",null));}
 private JSONObject unseal(String raw) throws Exception {
  if(raw==null)return null;
  String[] p=raw.split("\\.",-1);if(p.length!=2)throw new GeneralSecurityException("cache format");
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,cacheKey(false),new GCMParameterSpec(128,decode(p[0])));c.updateAAD(PACKAGE.getBytes(StandardCharsets.UTF_8));
  return new JSONObject(new String(c.doFinal(decode(p[1])),StandardCharsets.UTF_8));
 }
 private String seal(JSONObject data) throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,cacheKey(true));c.updateAAD(PACKAGE.getBytes(StandardCharsets.UTF_8));
  return encode(c.getIV())+"."+encode(c.doFinal(data.toString().getBytes(StandardCharsets.UTF_8)));
 }
 private void write(JSONObject data) throws Exception{
  if(!prefs.edit().putString("sealed",seal(data)).commit())throw new GeneralSecurityException("cache write failed");
 }
 private String ownerSlot(String owner) throws GeneralSecurityException{
  if(owner==null||!owner.matches("[a-f0-9]{64}"))throw new GeneralSecurityException("invalid owner");
  return "sealed-owner-v2-"+owner;
 }
 // Check the authenticated ciphertext AND the signed record before moving a
 // license between the current slot and its per-owner archive. Never import
 // a record from another owner even if the file is copied to the wrong slot.
 private JSONObject checkedRecord(JSONObject r,String owner) throws Exception{
  if(r==null)return null;
  if(!owner.equals(r.getString("owner")))throw new GeneralSecurityException("archive scope mismatch");
  JSONObject p=verify(r.getString("lease"),owner);
  if(p.getLong("seq")!=r.getLong("seq")||p.getLong("iat")!=r.getLong("iat")||
     !p.getString("status").equals(r.getString("status"))||!p.getString("tokenHash").equals(r.getString("tokenHash")))throw new GeneralSecurityException("archive record mismatch");
  return r;
 }
 // A single atomic preference transaction swaps only native license records.
 // Legacy single-slot installations migrate lazily, without touching accounting.
 // A restored record is always suppressed until a fresh authoritative purchase
 // verification; its last sequence/revocation is retained for replay checks.
 private void selectOwner(String owner,IdentityBinding old) throws Exception{
  String target=ownerSlot(owner);
  JSONObject previous=read();
  if(previous!=null&&owner.equals(previous.getString("owner"))){
   checkedRecord(previous,owner);
   if(prefs.contains(target))throw new GeneralSecurityException("ambiguous owner archive");
   if(old==null||!owner.equals(old.owner))suppress(owner);
   return;
  }
  JSONObject restored=checkedRecord(unseal(prefs.getString(target,null)),owner);
  SharedPreferences.Editor edit=prefs.edit();
  if(previous!=null){
   String from=previous.getString("owner"),slot=ownerSlot(from);
   checkedRecord(previous,from);
   if(prefs.contains(slot))throw new GeneralSecurityException("ambiguous previous archive");
   previous.put("suppressed",true);
   edit.putString(slot,seal(previous));
  }
  if(restored==null)edit.remove("sealed");
  else {restored.put("suppressed",true);edit.putString("sealed",seal(restored));}
  edit.remove(target);
  if(!edit.commit())throw new GeneralSecurityException("owner selection failed");
 }
 // A separate device-bound identity marker is only a scope selector, never an
 // entitlement or an online credential. It contains no Google token or bearer.
 static final class IdentityBinding {
  final String owner,marker;
  private IdentityBinding(String owner,String marker){this.owner=owner;this.marker=marker;}
 }
 private IdentityBinding readBinding() throws Exception{
  if(identityBlocked)return null;
  String raw=prefs.getString("identity",null);if(raw==null)return null;
  String[] parts=raw.split("\\.",-1);if(parts.length!=2||raw.length()>2048)throw new GeneralSecurityException("identity format");
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,sealedKey(IDENTITY_KEY,false),new GCMParameterSpec(128,decode(parts[0])));
  c.updateAAD(IDENTITY_AAD.getBytes(StandardCharsets.UTF_8));
  JSONObject p=new JSONObject(new String(c.doFinal(decode(parts[1])),StandardCharsets.UTF_8));
  String owner=p.getString("owner"),marker=p.getString("marker");
  if(p.getInt("v")!=1||!owner.matches("[a-f0-9]{64}")||!marker.matches("[a-f0-9-]{36}")||!deviceId().equals(p.getString("device")))throw new GeneralSecurityException("identity scope");
  return new IdentityBinding(owner,marker);
 }
 synchronized IdentityBinding boundIdentity(){try{return readBinding();}catch(Exception e){return null;}}
 synchronized boolean bindingCurrent(IdentityBinding candidate){
  IdentityBinding current=boundIdentity();
  return candidate!=null&&current!=null&&candidate.owner.equals(current.owner)&&candidate.marker.equals(current.marker);
 }
 // Called only after the native server session was successfully verified.
 // Rotate the identity key so a copied old marker cannot be reused after logout
 // or explicit reauthentication. Preserve the accounting and signed lease records.
 synchronized IdentityBinding bindIdentity(String owner) throws Exception{
  if(owner==null||!owner.matches("[a-f0-9]{64}"))throw new GeneralSecurityException("invalid owner");
  IdentityBinding old=boundIdentity();
  identityBlocked=true;
  // Invalidate the previous marker before changing the selected license slot.
  KeyStore keys=keyStore();if(keys.containsAlias(IDENTITY_KEY))keys.deleteEntry(IDENTITY_KEY);
  selectOwner(owner,old);
  String marker=java.util.UUID.randomUUID().toString();
  JSONObject data=new JSONObject().put("v",1).put("owner",owner).put("device",deviceId()).put("marker",marker);
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,sealedKey(IDENTITY_KEY,true));c.updateAAD(IDENTITY_AAD.getBytes(StandardCharsets.UTF_8));
  String sealed=encode(c.getIV())+"."+encode(c.doFinal(data.toString().getBytes(StandardCharsets.UTF_8)));
  if(!prefs.edit().putString("identity",sealed).commit())throw new GeneralSecurityException("identity write failed");
  identityBlocked=false;
  return new IdentityBinding(owner,marker);
 }
 synchronized void forgetIdentity() throws Exception{
  IdentityBinding old=boundIdentity();identityBlocked=true;
  // Deleting this independent key also invalidates any stale encrypted marker.
  KeyStore keys=keyStore();if(keys.containsAlias(IDENTITY_KEY))keys.deleteEntry(IDENTITY_KEY);
  if(!prefs.edit().remove("identity").commit())throw new GeneralSecurityException("identity clear failed");
  if(old!=null)suppress(old.owner);
 }
 synchronized boolean boundActive(IdentityBinding binding){
  if(!bindingCurrent(binding))return false;
  String token=cachedReceipt(binding.owner);
  try{return token!=null&&activeFor(binding.owner,hex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))));}
  catch(Exception e){return false;}
 }
 // Without a fresh bearer only the already verified, signed receipt can be
 // used, under the same selected identity, boot and seven-day lease policy.
 // An explicit negative store observation cannot be replaced by cached PRO.
 synchronized String observeBound(IdentityBinding binding,String observation,String token) throws Exception{
  if(!bindingCurrent(binding))return "purchased".equals(observation)?"verification-required":observation;
  if("unavailable".equals(observation))return boundActive(binding)?"purchased":"unavailable";
  if("purchased".equals(observation)&&token!=null&&token.equals(cachedReceipt(binding.owner))&&boundActive(binding))return "purchased";
  suppress(binding.owner);
  return "pending".equals(observation)||"none".equals(observation)?observation:"verification-required";
 }
 private JSONObject verify(String lease,String owner) throws Exception{
  if(TRUSTED_RSA_SPKI.isEmpty()||lease==null||lease.length()>8192||owner==null||!owner.matches("[a-f0-9]{64}"))throw new GeneralSecurityException("not configured");
  String[] parts=lease.split("\\.",-1);if(parts.length!=2)throw new GeneralSecurityException("invalid format");
  PublicKey key=KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(TRUSTED_RSA_SPKI,Base64.DEFAULT)));
  byte[] bytes=decode(parts[0]);
  Signature sig=Signature.getInstance("SHA256withRSA");sig.initVerify(key);sig.update(bytes);if(!sig.verify(decode(parts[1])))throw new GeneralSecurityException("invalid signature");
  JSONObject p=new JSONObject(new String(bytes,StandardCharsets.UTF_8));
  if(p.getInt("v")!=1||!"cmf-play".equals(p.getString("iss"))||!PACKAGE.equals(p.getString("package"))||!PRODUCT.equals(p.getString("product"))||!owner.equals(p.getString("owner"))||!deviceId().equals(p.getString("device"))||!p.getString("tokenHash").matches("[a-f0-9]{64}"))throw new GeneralSecurityException("invalid scope");
  String status=p.getString("status");if(!"purchased".equals(status)&&!"revoked".equals(status))throw new GeneralSecurityException("invalid status");
  long iat=p.getLong("iat"),exp=p.getLong("exp");if(p.getLong("seq")<=0||iat<=0||exp-iat!=MAX_AGE)throw new GeneralSecurityException("invalid duration");
  return p;
 }
 // Validate exact response scope before persisting; never exposed to JavaScript.
 synchronized void acceptForPurchase(String lease,String owner,String tokenHash,String status) throws Exception{
  JSONObject p=verify(lease,owner);
  if(tokenHash==null||!tokenHash.equals(p.getString("tokenHash"))||!status.equals(p.getString("status")))throw new GeneralSecurityException("response scope mismatch");
  accept(lease,owner,null,true);
 }
 synchronized void acceptReceipt(String lease,String owner,String token,String tokenHash,String status,boolean permitPurchased) throws Exception{
  JSONObject p=verify(lease,owner);
  if(token==null||token.isEmpty()||token.length()>4096||!tokenHash.equals(hex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))))||!tokenHash.equals(p.getString("tokenHash"))||!status.equals(p.getString("status")))throw new GeneralSecurityException("response scope mismatch");
  accept(lease,owner,token,permitPurchased);
 }
 // Store the receipt only inside the sealed license record, never in JS or backup.
 synchronized String cachedReceipt(String owner){
  try{JSONObject r=read();if(r==null||!owner.equals(r.getString("owner")))return null;
   JSONObject p=verify(r.getString("lease"),owner);String token=r.optString("receipt","");
   if(token.isEmpty()||token.length()>4096||!p.getString("tokenHash").equals(hex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)))))return null;
   return token;
  }catch(Exception e){return null;}
 }
 synchronized boolean mayRenew(String owner,String tokenHash){
  try{JSONObject r=read();if(r==null||r.optBoolean("suppressed",false)||!owner.equals(r.getString("owner")))return false;
   JSONObject p=verify(r.getString("lease"),owner);return "purchased".equals(p.getString("status"))&&tokenHash.equals(p.getString("tokenHash"));
  }catch(Exception e){return false;}
 }
 synchronized void suppress(String owner) throws Exception{
  JSONObject r=read();if(r!=null&&owner.equals(r.getString("owner"))&&!r.optBoolean("suppressed",false)){r.put("suppressed",true);write(r);}
 }
 synchronized boolean activeFor(String owner,String tokenHash){
  try{JSONObject r=read();return r!=null&&owner.equals(r.getString("owner"))&&tokenHash.equals(r.getString("tokenHash"))&&active();}catch(Exception e){return false;}
 }
 // Only internal authenticated native transport may call this; never exposed as a plugin method.
 synchronized void accept(String lease,String authenticatedOwner) throws Exception{accept(lease,authenticatedOwner,null,true);}
 private void accept(String lease,String authenticatedOwner,String token,boolean permitPurchased) throws Exception{
  JSONObject p=verify(lease,authenticatedOwner);long now=System.currentTimeMillis(),elapsed=SystemClock.elapsedRealtime();int boot=boot();
  if(boot<0||p.getLong("iat")>now+SKEW||p.getLong("exp")<=now)throw new GeneralSecurityException("invalid time");
  JSONObject previous=read();
  if(previous!=null){
   if(!authenticatedOwner.equals(previous.getString("owner")))throw new GeneralSecurityException("select authenticated owner before changing license");
   if(p.getLong("seq")<=previous.getLong("seq")||p.getLong("iat")<previous.getLong("iat"))throw new GeneralSecurityException("stale authorization");
   if("revoked".equals(previous.getString("status"))&&previous.getString("tokenHash").equals(p.getString("tokenHash"))&&"purchased".equals(p.getString("status")))throw new GeneralSecurityException("revoked token");
  }
  JSONObject next=new JSONObject().put("lease",lease).put("owner",authenticatedOwner).put("seq",p.getLong("seq")).put("iat",p.getLong("iat")).put("status",p.getString("status")).put("tokenHash",p.getString("tokenHash")).put("wall",now).put("elapsed",elapsed).put("boot",boot).put("suppressed",!permitPurchased);
  if(token!=null)next.put("receipt",token);
  write(next);
 }
 synchronized boolean active(){
  try{
   JSONObject r=read();if(r==null||r.optBoolean("suppressed",false)||boot()<0||boot()!=r.getInt("boot"))return false;
   JSONObject p=verify(r.getString("lease"),r.getString("owner"));
   long elapsed=SystemClock.elapsedRealtime()-r.getLong("elapsed");
   long wall=System.currentTimeMillis(),expected=r.getLong("wall")+elapsed;
   if(elapsed<0||wall+SKEW<expected)return false;
   return "purchased".equals(p.getString("status"))&&Math.max(wall,expected)<p.getLong("exp");
  }catch(Exception e){return false;}
 }
}
