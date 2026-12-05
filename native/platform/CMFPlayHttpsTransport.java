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
  this(origin,bearer,url->(HttpsURLConnection)url.openConnection());
 }
 // Package-private seam for disposable instrumentation trust, never a JS setting.
 CMFPlayHttpsTransport(URI origin,String bearer,ConnectionFactory factory){
  if(origin==null||!"https".equals(origin.getScheme())||origin.getHost()==null||
     origin.getUserInfo()!=null||origin.getRawQuery()!=null||origin.getRawFragment()!=null||
     !(origin.getRawPath().isEmpty()||"/".equals(origin.getRawPath()))||
     bearer==null||!bearer.matches("[A-Za-z0-9._~+/-]{1,2048}")||factory==null)
   throw new IllegalArgumentException("invalid native session configuration");
  this.origin=origin;this.bearer=bearer;this.factory=factory;
 }
 @Override public JSONObject post(String path,JSONObject request) throws Exception {
  if(!"/challenge".equals(path)&&!"/redeem".equals(path))throw new IllegalArgumentException("unknown endpoint");
  byte[] bytes=request.toString().getBytes(StandardCharsets.UTF_8);
  if(bytes.length>16384)throw new IOException("request too large");
  HttpsURLConnection c=null;
  try{
   c=factory.open(origin.resolve(path).toURL());
   c.setInstanceFollowRedirects(false);c.setConnectTimeout(5000);c.setReadTimeout(10000);
   c.setRequestMethod("POST");c.setDoOutput(true);c.setUseCaches(false);
   c.setRequestProperty("Authorization","Bearer "+bearer);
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
