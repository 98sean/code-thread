"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SidebarProvider = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
class SidebarProvider {
    constructor(extensionUri, store, commentCtrl, getAuthor) {
        this.extensionUri = extensionUri;
        this.store = store;
        this.commentCtrl = commentCtrl;
        this.getAuthor = getAuthor;
    }
    resolveWebviewView(webviewView, _context, _token) {
        this.view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.extensionUri],
        };
        webviewView.webview.html = this.getHtml();
        webviewView.webview.onDidReceiveMessage(msg => {
            switch (msg.type) {
                case 'newThread':
                    this.commentCtrl.createFromSelection(this.getAuthor());
                    break;
                case 'refresh':
                    this.refresh();
                    break;
                case 'jumpTo': {
                    const thread = this.store.get(msg.threadId);
                    if (!thread)
                        break;
                    const uri = vscode.Uri.parse(thread.uri);
                    const range = new vscode.Range(thread.range.startLine, thread.range.startChar, thread.range.endLine, thread.range.endChar);
                    vscode.window.showTextDocument(uri, {
                        selection: range,
                        preserveFocus: false,
                    });
                    break;
                }
                case 'reply':
                    this.commentCtrl.replyToThread(msg.threadId, msg.body, this.getAuthor());
                    this.refresh();
                    break;
                case 'resolve':
                    this.commentCtrl.resolveThread(msg.threadId);
                    this.refresh();
                    break;
                case 'delete':
                    this.commentCtrl.deleteThread(msg.threadId);
                    this.refresh();
                    break;
            }
        });
        // Push current data on first load
        this.refresh();
    }
    refresh() {
        this.view?.webview.postMessage({
            type: 'update',
            threads: this.store.getAll(),
        });
    }
    getHtml() {
        const htmlPath = path.join(this.extensionUri.fsPath, 'media', 'sidebar.html');
        return fs.readFileSync(htmlPath, 'utf8');
    }
}
exports.SidebarProvider = SidebarProvider;
//# sourceMappingURL=sidebarProvider.js.map