import UIKit
import WebKit
import QuartzCore

/// MEERASH-CHESS Hybrid Native iOS Bridge Controller (Architecture B)
/// Hosts the existing Three.js 3D WebGL2 Sanctuary inside WKWebView with ProMotion 120Hz,
/// UIFeedbackGenerator haptics, and ProcessInfo thermal state monitoring.
class BridgeViewController: UIViewController, WKScriptMessageHandler {
    private var webView: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        let contentController = WKUserContentController()
        contentController.add(self, name: "MeerashNative")

        let refreshHz = Int(UIScreen.main.maximumFramesPerSecond)
        let bootstrapJS = """
        window.__MEERASH_IOS_REFRESH_HZ__ = \(refreshHz);
        """
        let userScript = WKUserScript(source: bootstrapJS, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        contentController.addUserScript(userScript)

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.allowsInlineMediaPlayback = true
        if #available(iOS 15.0, *) {
            config.preferences.isElementFullscreenEnabled = true
        }

        webView = WKWebView(frame: view.bounds, configuration: config)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.backgroundColor = .black
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        view.addSubview(webView)

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(onThermalStateDidChange),
            name: ProcessInfo.thermalStateDidChangeNotification,
            object: nil
        )
    }

    @objc private func onThermalStateDidChange() {
        let state = ProcessInfo.processInfo.thermalState
        let stateStr: String
        switch state {
        case .nominal: stateStr = "nominal"
        case .fair: stateStr = "fair"
        case .serious: stateStr = "serious"
        case .critical: stateStr = "critical"
        @unknown default: stateStr = "nominal"
        }
        let js = "window.FtechGraphicsEngine && window.FtechGraphicsEngine.onThermalStateChanged('\(stateStr)');"
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "MeerashNative",
              let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        if action == "haptic" {
            let style = (body["style"] as? String) ?? "medium"
            let generator: UIImpactFeedbackGenerator
            switch style {
            case "light": generator = UIImpactFeedbackGenerator(style: .light)
            case "heavy": generator = UIImpactFeedbackGenerator(style: .heavy)
            default: generator = UIImpactFeedbackGenerator(style: .medium)
            }
            generator.prepare()
            generator.impactOccurred()
        }
    }
}
