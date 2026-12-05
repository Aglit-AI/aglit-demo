package ai.aglit.world.demo;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.Map;

public final class AglitWorldActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String GAME_URL = "https://" + ASSET_HOST + "/index.html";
    private static final Map<String, String> ASSET_TYPES = Map.of(
            "index.html", "text/html",
            "styles.css", "text/css",
            "game.js", "text/javascript",
            "dev-preview.js", "text/javascript",
            "art.js", "text/javascript",
            "levels.js", "text/javascript",
            "records.js", "text/javascript",
            "lucas.png", "image/png",
            "lucas-sprites.png", "image/png");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView game = new WebView(this);
        game.setBackgroundColor(Color.rgb(26, 40, 53));
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if (!"GET".equals(request.getMethod()) || !isGameOrigin(url) || path == null || !path.startsWith("/")) {
                    return missingAsset();
                }
                String name = path.substring(1);
                String type = ASSET_TYPES.get(name);
                if (type == null) {
                    return missingAsset();
                }
                try {
                    String encoding = type.startsWith("text/") ? "utf-8" : null;
                    return new WebResourceResponse(type, encoding, getAssets().open(name));
                } catch (IOException missing) {
                    return missingAsset();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !GAME_URL.equals(request.getUrl().toString());
            }
        });
        setContentView(game);
        game.loadUrl(GAME_URL);
    }

    private static boolean isGameOrigin(Uri url) {
        return "https".equals(url.getScheme()) && ASSET_HOST.equals(url.getAuthority());
    }

    private static WebResourceResponse missingAsset() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), null);
    }
}
