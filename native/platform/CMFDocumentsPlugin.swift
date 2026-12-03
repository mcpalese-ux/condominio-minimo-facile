import Capacitor
import UIKit
import QuickLook

@objc(CMFDocumentsPlugin)
public class CMFDocumentsPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    public let identifier = "CMFDocumentsPlugin"
    public let jsName = "CMFDocuments"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "printReport", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openFile", returnType: CAPPluginReturnPromise)
    ]
    private var previewURL: URL?
    private var printBusy = false

    @objc func printReport(_ call: CAPPluginCall) {
        guard let html = call.getString("html"), !html.isEmpty, html.utf8.count <= 8 * 1024 * 1024 else { call.reject("Documento non valido o troppo grande."); return }
        DispatchQueue.main.async {
            guard !self.printBusy, UIPrintInteractionController.isPrintingAvailable, let parent = self.bridge?.viewController, parent.presentedViewController == nil else { call.reject("Stampa non disponibile o altra finestra aperta."); return }
            self.printBusy = true
            let controller = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = "Condominio Minimo Facile"
            controller.printInfo = info
            let formatter = UIMarkupTextPrintFormatter(markupText: html)
            formatter.perPageContentInsets = UIEdgeInsets(top: 18, left: 18, bottom: 18, right: 18)
            controller.printFormatter = formatter
            let completion: UIPrintInteractionController.CompletionHandler = { _, completed, error in
                self.printBusy = false
                if let error = error { call.reject(error.localizedDescription) }
                else { call.resolve(["completed": completed]) }
            }
            if UIDevice.current.userInterfaceIdiom == .pad {
                controller.present(from: parent.view.bounds, in: parent.view, animated: true, completionHandler: completion)
            } else {
                controller.present(animated: true, completionHandler: completion)
            }
        }
    }

    private func allowedFile(_ raw: String) -> URL? {
        guard let url = URL(string: raw), url.isFileURL,
              let base = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first else { return nil }
        let root = base.resolvingSymlinksInPath().standardizedFileURL
        let file = url.resolvingSymlinksInPath().standardizedFileURL
        let folder = file.deletingLastPathComponent()
        guard folder.deletingLastPathComponent().path == root.path,
              folder.lastPathComponent.range(of: "^cmf-share-[0-9]{13}-[a-f0-9-]{36}$", options: .regularExpression) != nil,
              ["pdf","png","jpg","jpeg","webp"].contains(file.pathExtension.lowercased()),
              let values = try? file.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey]), values.isRegularFile == true,
              let size = values.fileSize, size > 0, size <= 8 * 1024 * 1024 else { return nil }
        return file
    }
    @objc func openFile(_ call: CAPPluginCall) {
        guard let raw = call.getString("uri"), let url = allowedFile(raw) else { call.reject("File non valido."); return }
        DispatchQueue.main.async {
            guard let parent = self.bridge?.viewController, parent.presentedViewController == nil else { call.reject("Chiudi la finestra aperta."); return }
            guard QLPreviewController.canPreview(url as NSURL) else { call.resolve(["opened": false]); return }
            self.previewURL = url
            let controller = QLPreviewController()
            controller.dataSource = self
            parent.present(controller, animated: true) { call.resolve(["opened": true]) }
        }
    }
    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int { previewURL == nil ? 0 : 1 }
    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { previewURL! as NSURL }
}

class CMFViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() { bridge?.registerPluginInstance(CMFDocumentsPlugin()); bridge?.registerPluginInstance(CMFLicensePlugin()) }
}
