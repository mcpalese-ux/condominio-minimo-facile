package it.condominiominimofacile.app;

import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

/** HTTPS adapter, with platform TLS/hostname validation by default.
 * No endpoint or session is configured, and no Javascript API exposes this class.
 */
final class CMFPlayHttpsTransport implements CMFPlayProtocolClient.Transport {
 interface ConnectionFactory { HttpsURLConnection open(URL url) throws IOException; }
 private final URI origin;
 private final String bearer;
 private final ConnectionFactory factory;
 CMFPlayHttpsTransport(URI origin,String bearer){
  this(origin,bearer,url->(HttpsURLConnection)url.openConnection(),false);
 }
 // Package-private seam for disposable instrumentation trust, never a JS setting.
 CMFPlayHttpsTransport(URI origin,String bearer,ConnectionFactory factory){this(origin,bearer,factory,false);}
 private CMFPlayHttpsTransport(URI origin,String bearer,ConnectionFactory factory,boolean anonymous){
  if(origin==null||!"https".equals(origin.getScheme())||origin.getHost()==null||
     origin.getUserInfo()!=null||origin.getRawQuery()!=null||origin.getRawFragment()!=null||
     !(origin.getRawPath().isEmpty()||"/".equals(origin.getRawPath()))||
     (!anonymous&&(bearer==null||!bearer.matches("[A-Za-z0-9._~+/-]{1,2048}")))||(anonymous&&bearer!=null)||factory==null)
   throw new IllegalArgumentException("invalid native session configuration");
  this.origin=origin;this.bearer=bearer;this.factory=factory;
 }
 @Override public JSONObject post(String path,JSONObject request) throws Exception {
  if(!"/challenge".equals(path)&&!"/redeem".equals(path))throw new IllegalArgumentException("unknown endpoint");
  return send(path,request);
 }
 static JSONObject identity(URI origin,String path,String bearer,JSONObject request) throws Exception {
  return identity(origin,path,bearer,request,url->(HttpsURLConnection)url.openConnection());
 }
 // Package-private TLS seam for disposable instrumentation only.
 static JSONObject identity(URI origin,String path,String bearer,JSONObject request,ConnectionFactory factory) throws Exception {
  boolean anonymous="/identity/nonce".equals(path)||"/identity/exchange".equals(path);
  if(!anonymous&&!"/identity/logout".equals(path))throw new IllegalArgumentException("unknown identity endpoint");
  if((anonymous&&bearer!=null)||(!anonymous&&(bearer==null||!bearer.matches("[A-Za-z0-9_-]{43}"))))throw new IllegalArgumentException("invalid identity authorization");
  return new CMFPlayHttpsTransport(origin,bearer,factory,anonymous).send(path,request);
 }
 private JSONObject send(String path,JSONObject request) throws Exception {
  byte[] bytes=request.toString().getBytes(StandardCharsets.UTF_8);
  if(bytes.length>16384)throw new IOException("request too large");
  HttpsURLConnection c=null;
  try{
   c=factory.open(origin.resolve(path).toURL());
   c.setInstanceFollowRedirects(false);c.setConnectTimeout(5000);c.setReadTimeout(10000);
   c.setRequestMethod("POST");c.setDoOutput(true);c.setUseCaches(false);
   if(bearer!=null)c.setRequestProperty("Authorization","Bearer "+bearer);
   c.setRequestProperty("Content-Type","application/json; charset=utf-8");
   c.setRequestProperty("Accept","application/json");
   c.setFixedLengthStreamingMode(bytes.length);
   try(OutputStream out=c.getOutputStream()){out.write(bytes);}
   int code=c.getResponseCode();
   if(code==502||code==503||code==504)throw new CMFPlayProtocolClient.Unavailable(new IOException("temporary HTTP failure"));
   if(code!=200)throw new IOException("validator request failed");
   String contentType=c.getContentType();
   if(contentType==null||!contentType.toLowerCase(java.util.Locale.ROOT).startsWith("application/json"))
    throw new IOException("invalid response format");
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buffer=new byte[4096];int n;
    while((n=in.read(buffer))!=-1){if(out.size()+n>32768)throw new IOException("response too large");out.write(buffer,0,n);}
    return new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
   }
  }catch(ConnectException|SocketTimeoutException|UnknownHostException|NoRouteToHostException e){throw new CMFPlayProtocolClient.Unavailable(e);}
  finally{if(c!=null)c.disconnect();}
 }
}
