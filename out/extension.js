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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const threadStore_1 = require("./threadStore");
const commentController_1 = require("./commentController");
const sidebarProvider_1 = require("./sidebarProvider");
function activate(context) {
    console.log('Code Threads extension activated');
    const store = new threadStore_1.ThreadStore(context.workspaceState);
    // Author: use git user name or VS Code setting, fallback to OS username
    const getAuthor = () => {
        const configured = vscode.workspace.getConfiguration('codeThreads').get('author');
        if (configured)
            return configured;
        return process.env.USERNAME || process.env.USER || 'Anonymous';
    };
    const commentCtrl = new commentController_1.CommentController(store, (_thread) => sidebar.refresh(), () => sidebar.refresh());
    const sidebar = new sidebarProvider_1.SidebarProvider(context.extensionUri, store, commentCtrl, getAuthor);
    // Register sidebar view
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('codeThreads.sidebar', sidebar));
    // Restore threads from storage for any already-open editors
    for (const editor of vscode.window.visibleTextEditors) {
        commentCtrl.restoreForUri(editor.document.uri);
    }
    // Restore threads when a file opens
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(doc => {
        commentCtrl.restoreForUri(doc.uri);
    }));
    // Command: new thread from selection
    context.subscriptions.push(vscode.commands.registerCommand('codeThreads.newThread', () => {
        commentCtrl.createFromSelection(getAuthor());
    }));
    // Command: open sidebar
    context.subscriptions.push(vscode.commands.registerCommand('codeThreads.openSidebar', () => {
        vscode.commands.executeCommand('codeThreads.sidebar.focus');
    }));
    context.subscriptions.push(commentCtrl);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map