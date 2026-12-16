import Capacitor
import WebKit

@objc(GoogleAuthSessionPlugin)
public class GoogleAuthSessionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GoogleAuthSessionPlugin"
    public let jsName = "GoogleAuthSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise)
    ]

    private var browser: GoogleAuthBrowserController?

    @objc func start(_ call: CAPPluginCall) {
        guard let urlString = call.getString("url"), let url = URL(string: urlString) else {
            call.reject("Must provide a valid URL")
            return
        }
        guard let host = call.getString("callbackHost"), !host.isEmpty else {
            call.reject("Must provide callbackHost")
            return
        }
        let path = call.getString("callbackPath") ?? "/"
        DispatchQueue.main.async {
            guard let presenter = self.presenter() else {
                call.reject("No hay una ventana activa para mostrar Google")
                return
            }
            let browser = GoogleAuthBrowserController(startURL: url, callbackHost: host, callbackPath: path) { [weak self] result in
                self?.browser = nil
                switch result {
                case .success(let callbackURL):
                    call.resolve(["url": callbackURL])
                case .failure(let error):
                    call.reject(error.pluginMessage)
                }
            }
            self.browser = browser
            browser.modalPresentationStyle = .fullScreen
            presenter.present(browser, animated: true)
        }
    }

    private func presenter() -> UIViewController? {
        var controller = self.bridge?.viewController
        if controller == nil {
            controller = self.keyWindow()?.rootViewController
        }
        while let presented = controller?.presentedViewController {
            controller = presented
        }
        return controller
    }

    private func keyWindow() -> UIWindow? {
        if let window = self.bridge?.viewController?.view.window {
            return window
        }
        if let window = self.bridge?.webView?.window {
            return window
        }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        for scene in scenes {
            if let window = scene.windows.first(where: { $0.isKeyWindow }) {
                return window
            }
        }
        return scenes.first?.windows.first
    }
}

private enum GoogleAuthBrowserFailure: Error {
    case cancelled
    case message(String)

    var pluginMessage: String {
        switch self {
        case .cancelled:
            return "USER_CANCELLED"
        case .message(let text):
            return text
        }
    }
}

private final class GoogleAuthBrowserController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let startURL: URL
    private let callbackHost: String
    private let callbackPath: String
    private let onFinish: (Result<String, GoogleAuthBrowserFailure>) -> Void
    private var didFinish = false
    private var initialNavigation: WKNavigation?
    private let webView: WKWebView
    private let spinner = UIActivityIndicatorView(style: .large)

    init(startURL: URL, callbackHost: String, callbackPath: String, onFinish: @escaping (Result<String, GoogleAuthBrowserFailure>) -> Void) {
        self.startURL = startURL
        self.callbackHost = callbackHost
        self.callbackPath = callbackPath
        self.onFinish = onFinish
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = true
        self.webView = WKWebView(frame: .zero, configuration: configuration)
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let toolbar = UIToolbar()
        toolbar.translatesAutoresizingMaskIntoConstraints = false
        let cancel = UIBarButtonItem(title: "Cancelar", style: .plain, target: self, action: #selector(cancelLogin))
        toolbar.items = [cancel, UIBarButtonItem(barButtonSystemItem: .flexibleSpace, target: nil, action: nil)]
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.customUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"
        spinner.translatesAutoresizingMaskIntoConstraints = false
        spinner.hidesWhenStopped = true
        spinner.startAnimating()
        view.addSubview(toolbar)
        view.addSubview(webView)
        view.addSubview(spinner)
        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            toolbar.topAnchor.constraint(equalTo: guide.topAnchor),
            toolbar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            toolbar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.topAnchor.constraint(equalTo: toolbar.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            spinner.centerXAnchor.constraint(equalTo: webView.centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: webView.centerYAnchor)
        ])
        initialNavigation = webView.load(URLRequest(url: startURL))
    }

    @objc private func cancelLogin() {
        finish(.failure(.cancelled))
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        if isDisallowedUserAgent(url) {
            decisionHandler(.cancel)
            finish(.failure(.message("Google no permite abrir el inicio de sesión dentro de la app")))
            return
        }
        if isCallback(url) {
            decisionHandler(.cancel)
            finish(.success(url.absoluteString))
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        spinner.startAnimating()
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        spinner.stopAnimating()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        spinner.stopAnimating()
        if isIgnorableNavigationError(error) || navigation != initialNavigation {
            return
        }
        finish(.failure(.message(error.localizedDescription)))
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            webView.load(URLRequest(url: url))
        }
        return nil
    }

    private func isCallback(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased(), host == callbackHost.lowercased() else {
            return false
        }
        let path = url.path.isEmpty ? "/" : url.path
        if callbackPath != "/", !path.hasPrefix(callbackPath) {
            return false
        }
        return oauthValue(url, name: "code") != nil || oauthValue(url, name: "error") != nil
    }

    private func isDisallowedUserAgent(_ url: URL) -> Bool {
        return oauthValue(url, name: "error") == "disallowed_useragent"
    }

    private func oauthValue(_ url: URL, name: String) -> String? {
        let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        if let value = components?.queryItems?.first(where: { $0.name == name })?.value, !value.isEmpty {
            return value
        }
        guard let fragment = url.fragment, !fragment.isEmpty else {
            return nil
        }
        let fragmentItems = URLComponents(string: "https://callback.local/?\(fragment)")?.queryItems
        let value = fragmentItems?.first(where: { $0.name == name })?.value
        if let value = value, !value.isEmpty {
            return value
        }
        return nil
    }

    private func isIgnorableNavigationError(_ error: Error) -> Bool {
        let code = (error as NSError).code
        return code == NSURLErrorCancelled || code == 102
    }

    private func finish(_ result: Result<String, GoogleAuthBrowserFailure>) {
        guard !didFinish else {
            return
        }
        didFinish = true
        dismiss(animated: true) {
            self.onFinish(result)
        }
    }
}
