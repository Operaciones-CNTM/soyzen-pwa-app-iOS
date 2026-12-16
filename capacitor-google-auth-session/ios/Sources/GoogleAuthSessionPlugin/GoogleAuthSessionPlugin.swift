import AuthenticationServices
import Capacitor

@objc(GoogleAuthSessionPlugin)
public class GoogleAuthSessionPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "GoogleAuthSessionPlugin"
    public let jsName = "GoogleAuthSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise)
    ]

    private var session: ASWebAuthenticationSession?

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
        guard #available(iOS 17.4, *) else {
            call.reject("Se necesita iOS 17.4 o superior para iniciar sesión con Google")
            return
        }
        let callback = ASWebAuthenticationSession.Callback.https(host: host, path: path)
        let authSession = ASWebAuthenticationSession(url: url, callback: callback) { [weak self] callbackURL, error in
            DispatchQueue.main.async {
                self?.session = nil
                self?.finish(call: call, url: callbackURL, error: error)
            }
        }
        authSession.presentationContextProvider = self
        authSession.prefersEphemeralWebBrowserSession = false
        session = authSession
        DispatchQueue.main.async {
            guard self.presentationWindow() != nil else {
                self.session = nil
                call.reject("No hay una ventana activa para mostrar Google")
                return
            }
            if !authSession.start() {
                self.session = nil
                call.reject("No se pudo abrir el inicio de sesión de Google")
            }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return self.presentationWindow() ?? ASPresentationAnchor()
    }

    private func presentationWindow() -> UIWindow? {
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

    private func finish(call: CAPPluginCall, url: URL?, error: Error?) {
        if let authError = error as? ASWebAuthenticationSessionError, authError.code == .canceledLogin {
            call.reject("USER_CANCELLED")
            return
        }
        if let error = error {
            call.reject(error.localizedDescription)
            return
        }
        guard let url = url?.absoluteString, !url.isEmpty else {
            call.reject("GOOGLE_AUTH_MISSING_CALLBACK")
            return
        }
        call.resolve(["url": url])
    }
}
