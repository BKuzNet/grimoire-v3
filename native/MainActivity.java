package app.grimoire.reader.personal;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Offline-first WebView host for Grimoire UX. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";
    private static final int PICK_JSON = 101, SAVE_FILE = 102, IMPORT_JSON = 103, MAX_JSON = 16 * 1024 * 1024;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private WebView webView;
    private FrameLayout root;
    private View loading;
    private ValueCallback<Uri[]> fileChooser;
    private Export pendingExport;
    private String pendingImportMode;
    private boolean dark, imeVisible;
    private int insetLeft = -1, insetTop = -1, insetRight = -1, insetBottom = -1;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(243, 239, 229));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int left, top, right, bottom;
            boolean keyboard;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                left = safe.left; top = safe.top; right = safe.right; bottom = Math.max(safe.bottom, ime.bottom);
                keyboard = insets.isVisible(WindowInsets.Type.ime());
            } else {
                left = insets.getSystemWindowInsetLeft(); top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight(); bottom = insets.getSystemWindowInsetBottom();
                if (Build.VERSION.SDK_INT >= 28 && insets.getDisplayCutout() != null) {
                    left = Math.max(left, insets.getDisplayCutout().getSafeInsetLeft());
                    top = Math.max(top, insets.getDisplayCutout().getSafeInsetTop());
                    right = Math.max(right, insets.getDisplayCutout().getSafeInsetRight());
                    bottom = Math.max(bottom, insets.getDisplayCutout().getSafeInsetBottom());
                }
                keyboard = bottom > getResources().getDisplayMetrics().density * 160;
            }
            if (left != insetLeft || top != insetTop || right != insetRight || bottom != insetBottom) {
                insetLeft = left; insetTop = top; insetRight = right; insetBottom = bottom;
                view.setPadding(left, top, right, bottom);
            }
            if (keyboard != imeVisible) { imeVisible = keyboard; syncKeyboard(); }
            if (Build.VERSION.SDK_INT >= 30) return WindowInsets.CONSUMED;
            WindowInsets consumed = insets.consumeSystemWindowInsets();
            return Build.VERSION.SDK_INT >= 28 ? consumed.consumeDisplayCutout() : consumed;
        });
        try {
            createWebView();
        } catch (RuntimeException error) {
            showFatal("Для гримуара нужен включённый Android System WebView. Включите или обновите его в настройках телефона.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 33) BackApi33.register(this);
        root.requestApplyInsets();
    }

    private void createWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(243, 239, 229));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(Math.max(50, Math.min(300, Math.round(getResources().getConfiguration().fontScale * 100))));
        WebView.setWebContentsDebuggingEnabled(false);
        webView.addJavascriptInterface(new Bridge(), "AndroidApp");
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme())) return blocked();
                if (!HOST.equals(uri.getHost())) return !request.isForMainFrame() && "GET".equals(request.getMethod()) ? null : blocked();
                String path = uri.getPath();
                if (path == null || !path.startsWith("/assets/www/") || path.contains("..") || path.contains("\\") || path.indexOf(0) >= 0) return blocked();
                String asset = path.substring("/assets/".length());
                try {
                    String mime = mimeType(asset);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", "no-cache");
                    headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https:; img-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'");
                    headers.put("X-Content-Type-Options", "nosniff");
                    return new WebResourceResponse(mime, mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json") ? "UTF-8" : null,
                            200, "OK", headers, getAssets().open(asset));
                } catch (Exception error) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && "/assets/www/index.html".equals(uri.getPath())) return false;
                if (request.hasGesture() && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                }
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (!START.equals(url)) return;
                view.evaluateJavascript("Boolean(window.HTMLDialogElement&&window.ResizeObserver&&Object.hasOwn&&Array.prototype.at&&window.TextDecoder&&window.CSS&&CSS.supports('height','100dvh'))", supported -> {
                    if (!"true".equals(supported)) {
                        showFatal("Нужно обновить Android System WebView или Chrome через магазин приложений, затем открыть гримуар снова.");
                        return;
                    }
                    if (loading != null) loading.setVisibility(View.GONE);
                    syncKeyboard();
                });
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showFatal("Гримуар не открылся. Закройте приложение и откройте его снова.");
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                root.removeView(view); view.destroy(); webView = null;
                new AlertDialog.Builder(MainActivity.this).setTitle("Гримуар")
                    .setMessage("Просмотрщик был остановлен системой. Сохранённое избранное остаётся в приложении.")
                    .setPositiveButton("Открыть снова", (d, w) -> recreate())
                    .setNegativeButton("Закрыть", (d, w) -> finish()).setCancelable(false).show();
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setTitle("Гримуар").setMessage(message)
                    .setPositiveButton("Хорошо", (d, w) -> result.confirm()).setOnCancelListener(d -> result.cancel()).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setTitle("Гримуар").setMessage(message)
                    .setPositiveButton("Продолжить", (d, w) -> result.confirm())
                    .setNegativeButton("Отмена", (d, w) -> result.cancel()).setOnCancelListener(d -> result.cancel()).show();
                return true;
            }
            @Override public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                input.setText(defaultValue != null ? defaultValue : "");
                input.setSingleLine(true);
                int pad = Math.round(getResources().getDisplayMetrics().density * 16);
                FrameLayout box = new FrameLayout(MainActivity.this);
                box.setPadding(pad, pad / 2, pad, 0);
                box.addView(input);
                new AlertDialog.Builder(MainActivity.this).setTitle("Гримуар").setMessage(message).setView(box)
                    .setPositiveButton("Сохранить", (d, w) -> result.confirm(input.getText().toString()))
                    .setNegativeButton("Отмена", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel()).show();
                return true;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileChooser != null) fileChooser.onReceiveValue(null);
                fileChooser = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream", "application/zip", "application/x-zip-compressed"});
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivityForResult(intent, PICK_JSON); }
                catch (Exception error) { fileChooser.onReceiveValue(null); fileChooser = null; }
                return true;
            }
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) android.util.Log.e("Grimoire", message.sourceId() + ":" + message.lineNumber() + " " + message.message());
                return true;
            }
        });
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout overlay = new LinearLayout(this); overlay.setOrientation(LinearLayout.VERTICAL); overlay.setGravity(Gravity.CENTER);
        overlay.setBackgroundColor(Color.rgb(243, 239, 229));
        ProgressBar progress = new ProgressBar(this); overlay.addView(progress);
        TextView label = new TextView(this); label.setText("Открываем гримуар…"); label.setTextColor(Color.rgb(36, 72, 77)); label.setTextSize(16); label.setPadding(0, 24, 0, 0); overlay.addView(label);
        loading = overlay; root.addView(loading, new FrameLayout.LayoutParams(-1, -1));
        webView.loadUrl(START);
    }

    private static String mimeType(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js") || path.endsWith(".mjs")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
        if (path.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private static byte[] readAll(InputStream input, int max) throws Exception {
        java.io.ByteArrayOutputStream output = new java.io.ByteArrayOutputStream(); byte[] buffer = new byte[8192]; int size;
        while ((size = input.read(buffer)) != -1) { if (output.size() + size > max) throw new Exception("File too large"); output.write(buffer, 0, size); }
        return output.toByteArray();
    }
    private void syncKeyboard() {
        if (webView != null) webView.evaluateJavascript("document.documentElement.classList.toggle('keyboard-open'," + imeVisible + ");", null);
    }
    private void setNativeTheme(String theme) {
        dark = "dark".equals(theme); int color = dark ? Color.rgb(16, 23, 34) : Color.rgb(243, 239, 229);
        if (root != null) root.setBackgroundColor(color);
        if (webView != null) webView.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) { int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; controller.setSystemBarsAppearance(dark ? 0 : mask, mask); }
        } else {
            View decor = getWindow().getDecorView(); int flags = decor.getSystemUiVisibility();
            int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decor.setSystemUiVisibility(dark ? flags & ~mask : flags | mask);
        }
    }
    private void showFatal(String text) {
        new AlertDialog.Builder(this).setTitle("Гримуар").setMessage(text).setPositiveButton("Закрыть", (d, w) -> finish()).setCancelable(false).show();
    }
    private boolean trustedDocument() { return webView != null && START.equals(webView.getUrl()); }
    private String safeName(String name, String extension) {
        String value = name == null ? "Гримуар" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (value.length() > 140) value = value.substring(0, 140);
        if (value.isEmpty()) value = "Гримуар";
        if (!value.toLowerCase(java.util.Locale.ROOT).endsWith(extension)) value += extension;
        return value;
    }
    private void beginExport(Export export) {
        if (!trustedDocument() || pendingExport != null) return;
        pendingExport = export;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(export.mime);
        intent.putExtra(Intent.EXTRA_TITLE, export.name);
        try { startActivityForResult(intent, SAVE_FILE); }
        catch (Exception error) { pendingExport = null; }
    }
    public final class Bridge {
        private android.database.sqlite.SQLiteDatabase db;
        private boolean fts;
        private android.database.sqlite.SQLiteDatabase database(){
            if(db==null){
                db=openOrCreateDatabase("grimoire_search.db",MODE_PRIVATE,null);
                db.execSQL("CREATE TABLE IF NOT EXISTS edition(k TEXT NOT NULL)");
                try{
                    db.execSQL("CREATE VIRTUAL TABLE IF NOT EXISTS docs USING fts5(id UNINDEXED,body,tokenize='trigram')");
                    fts=true;
                }catch(android.database.sqlite.SQLiteException unavailable){
                    db.execSQL("CREATE TABLE IF NOT EXISTS fallback(id TEXT PRIMARY KEY,body TEXT NOT NULL)");
                }
            }
            return db;
        }
        private String table(){return fts?"docs":"fallback";}
        @JavascriptInterface public boolean hasIndex(String key){
            database();
            try(android.database.Cursor c=db.rawQuery("SELECT 1 FROM edition WHERE k=?",new String[]{table()+key})){return c.moveToFirst();}
        }
        @JavascriptInterface public void beginIndex(){
            database().beginTransaction();
            db.execSQL("DELETE FROM edition");
            db.execSQL("DELETE FROM "+table());
        }
        @JavascriptInterface public void indexRows(String rows) throws org.json.JSONException{
            org.json.JSONArray a=new org.json.JSONArray(rows);
            try(android.database.sqlite.SQLiteStatement stmt=db.compileStatement("INSERT INTO "+table()+"(id,body) VALUES (?,?)")){
                for(int i=0;i<a.length();i++){
                    org.json.JSONArray row=a.getJSONArray(i);
                    stmt.bindString(1,row.getString(0));stmt.bindString(2,row.getString(1));stmt.executeInsert();
                }
            }
        }
        @JavascriptInterface public void commitIndex(String key){
            db.execSQL("INSERT INTO edition VALUES (?)",new String[]{table()+key});
            db.setTransactionSuccessful();db.endTransaction();
        }
        @JavascriptInterface public void abortIndex(){if(db!=null&&db.inTransaction())db.endTransaction();}
        @JavascriptInterface public String searchIndex(String query){
            database();
            java.util.ArrayList<String> args=new java.util.ArrayList<>();
            StringBuilder sql=new StringBuilder("SELECT id FROM "+table()+" WHERE 1");
            StringBuilder terms=new StringBuilder();
            for(String word:query.trim().split(" +")){
                if(fts&&word.codePointCount(0,word.length())>=3){
                    if(terms.length()>0)terms.append(" AND ");
                    terms.append('"').append(word.replace("\"","\"\"")).append('"');
                }else{sql.append(" AND instr(body,?)>0");args.add(word);}
            }
            if(terms.length()>0){sql.append(" AND docs MATCH ?");args.add(terms.toString());}
            org.json.JSONArray result=new org.json.JSONArray();
            try(android.database.Cursor c=db.rawQuery(sql.toString(),args.toArray(new String[0]))){
                while(c.moveToNext())result.put(c.getString(0));
            }
            return result.toString();
        }
        @JavascriptInterface public void touch(){main.post(()->{if(trustedDocument())webView.performHapticFeedback(android.view.HapticFeedbackConstants.KEYBOARD_TAP);});}
        @JavascriptInterface public void share(String text){
            main.post(()->{if(trustedDocument()&&text!=null&&text.length()<100000){
                Intent intent=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                startActivity(Intent.createChooser(intent,"Гримуар"));
            }});
        }

        @JavascriptInterface public void importJson(String mode) {
            if (!"all".equals(mode) && !"list".equals(mode)) return;
            main.post(() -> {
                if (!trustedDocument() || pendingImportMode != null) return;
                pendingImportMode = mode;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream", "application/zip", "application/x-zip-compressed"});
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivityForResult(intent, IMPORT_JSON); }
                catch (Exception error) { pendingImportMode = null; }
            });
        }
        @JavascriptInterface public void exportJson(String json, String name) {
            if (json == null || json.length() > MAX_JSON) return;
            try {
                new JSONObject(json); byte[] data = json.getBytes(StandardCharsets.UTF_8);
                if (data.length > MAX_JSON) return;
                Export export = new Export(safeName(name, ".json"), "application/json", data);
                main.post(() -> beginExport(export));
            } catch (Exception ignored) { }
        }
        @JavascriptInterface public void copyText(String text) {
            if (text == null) return;
            main.post(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Гримуар", text));
            });
        }
        @JavascriptInterface public void setKeepScreenOn(boolean keepOn) {
            main.post(() -> {
                if (keepOn) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void setTheme(String theme) { main.post(() -> { if (trustedDocument()) setNativeTheme(theme); }); }
    }
    private static final class Export {
        final String name, mime; final byte[] data;
        Export(String name, String mime, byte[] data) { this.name = name; this.mime = mime; this.data = data; }
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_JSON) {
            if (fileChooser != null) {
                Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
                fileChooser.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null); fileChooser = null;
            }
        } else if (request == IMPORT_JSON) {
            final String mode = pendingImportMode; pendingImportMode = null;
            final Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            if (mode == null || uri == null) return;
            files.execute(() -> {
                try (InputStream input = getContentResolver().openInputStream(uri)) {
                    if (input == null) throw new Exception("No input stream");
                    byte[] bytes = readAll(input, MAX_JSON);
                    new JSONObject(new String(bytes, StandardCharsets.UTF_8));
                    main.post(() -> {
                        if (!trustedDocument()) return;
                        webView.evaluateJavascript("grimoireBeginImport(" + JSONObject.quote(mode) + ");", ignored -> sendImportChunk(bytes, 0));
                    });
                } catch (Exception ignored) { }
            });
        } else if (request == SAVE_FILE) {
            final Export export = pendingExport; pendingExport = null;
            final Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            if (uri == null || export == null) return;
            files.execute(() -> {
                try (InputStream input = new ByteArrayInputStream(export.data);
                     OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                    if (output == null) throw new Exception("No output stream");
                    byte[] buffer = new byte[32768]; int n; while ((n = input.read(buffer)) != -1) output.write(buffer, 0, n);
                    output.flush();
                } catch (Exception ignored) { }
            });
        }
    }
    private void sendImportChunk(byte[] bytes, int offset) {
        if (!trustedDocument() || isFinishing()) return;
        if (offset >= bytes.length) { webView.evaluateJavascript("grimoireFinishImport();", null); return; }
        int length = Math.min(48 * 1024, bytes.length - offset);
        String chunk = android.util.Base64.encodeToString(bytes, offset, length, android.util.Base64.NO_WRAP);
        webView.evaluateJavascript("grimoireAppendImport(" + JSONObject.quote(chunk) + ");", ignored -> main.post(() -> sendImportChunk(bytes, offset + length)));
    }
    void handleBack() {
        if (webView == null) { finish(); return; }
        if (imeVisible) { ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(webView.getWindowToken(), 0); return; }
        webView.evaluateJavascript("typeof grimoireAndroidBack==='function'?grimoireAndroidBack():false", handled -> {
            if (!"true".equals(handled)) { if (webView != null && webView.canGoBack()) webView.goBack(); else finish(); }
        });
    }
    @Override public void onBackPressed() { handleBack(); }
    @Override public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        if (webView != null) webView.getSettings().setTextZoom(Math.max(50, Math.min(300, Math.round(configuration.fontScale * 100))));
        if (root != null) root.requestApplyInsets();
    }
    @Override protected void onPause() {
        if (webView != null) webView.evaluateJavascript("if(typeof rememberView==='function')rememberView();", null);
        super.onPause();
    }
    @Override protected void onDestroy() {
        if (fileChooser != null) { fileChooser.onReceiveValue(null); fileChooser = null; }
        if (webView != null) { root.removeView(webView); webView.removeJavascriptInterface("AndroidApp"); webView.destroy(); webView = null; }
        files.shutdown(); super.onDestroy();
    }
    private static final class BackApi33 {
        static void register(MainActivity activity) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, activity::handleBack);
        }
    }
}
