package it.condominiominimofacile.app;

import android.content.Context;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.print.PrintJob;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "CMFDocuments")
public class CMFDocumentsPlugin extends Plugin {
    private WebView printView;
    private PrintJob printJob;
    private boolean loading;

    @PluginMethod
    public void printReport(PluginCall call) {
        String html = call.getString("html");
        if (html == null || html.isEmpty() || html.getBytes(StandardCharsets.UTF_8).length > 8 * 1024 * 1024) { call.reject("Documento non valido o troppo grande."); return; }
        getActivity().runOnUiThread(() -> {
            if (loading || (printJob != null && !printJob.isCompleted() && !printJob.isCancelled() && !printJob.isFailed())) { call.reject("Stampa già in corso."); return; }
            if (printView != null) { printView.destroy(); printView = null; }
            loading = true;
            try {
                printView = new WebView(getActivity());
                printView.getSettings().setJavaScriptEnabled(false);
                printView.getSettings().setAllowFileAccess(false);
                printView.getSettings().setAllowContentAccess(false);
                printView.getSettings().setBlockNetworkLoads(true);
                printView.setWebViewClient(new WebViewClient() {
                    @Override public void onPageFinished(WebView view, String url) {
                        if (!loading) return;
                        loading = false;
                        try {
                            PrintManager manager = (PrintManager)getActivity().getSystemService(Context.PRINT_SERVICE);
                            if (manager == null) { call.reject("Stampa non disponibile."); return; }
                            printJob = manager.print("Condominio Minimo Facile", view.createPrintDocumentAdapter("Condominio Minimo Facile"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                            JSObject result = new JSObject(); result.put("opened", true); call.resolve(result);
                        } catch (Exception e) { call.reject("Impossibile aprire la stampa."); }
                    }
                });
                printView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            } catch (Exception e) { loading = false; call.reject("Impossibile preparare la stampa."); }
        });
    }

    @PluginMethod
    public void openFile(PluginCall call) {
        String raw = call.getString("uri");
        try {
            if (raw == null) throw new Exception();
            Uri uri = Uri.parse(raw);
            if (!"file".equals(uri.getScheme()) || uri.getPath() == null) throw new Exception();
            File root = getContext().getCacheDir().getCanonicalFile();
            File file = new File(uri.getPath()).getCanonicalFile();
            File folder = file.getParentFile();
            if (folder == null || !root.equals(folder.getParentFile()) || !folder.getName().matches("cmf-share-[0-9]{13}-[a-f0-9-]{36}") || !file.isFile() || file.length() <= 0 || file.length() > 8 * 1024 * 1024) throw new Exception();
            String name = file.getName().toLowerCase(java.util.Locale.ROOT);
            String mime = name.endsWith(".pdf") ? "application/pdf" : name.endsWith(".png") ? "image/png" : (name.endsWith(".jpg") || name.endsWith(".jpeg")) ? "image/jpeg" : name.endsWith(".webp") ? "image/webp" : null;
            if (mime == null) throw new Exception();
            Uri content = FileProvider.getUriForFile(getContext(), getContext().getPackageName()+".fileprovider", file);
            getActivity().runOnUiThread(() -> {
                JSObject result = new JSObject();
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW);
                    intent.setDataAndType(content, mime);
                    intent.setClipData(ClipData.newRawUri("Documento", content));
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    getActivity().startActivity(intent);
                    result.put("opened", true);
                } catch (android.content.ActivityNotFoundException e) { result.put("opened", false); }
                catch (Exception e) { call.reject("Impossibile aprire il documento."); return; }
                call.resolve(result);
            });
        } catch (Exception e) { call.reject("File non valido."); }
    }
    @Override protected void handleOnDestroy() {
        if (printView != null) { printView.destroy(); printView = null; }
        super.handleOnDestroy();
    }
}
