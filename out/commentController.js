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
exports.CommentController = void 0;
const vscode = __importStar(require("vscode"));
/**
 * Manages VS Code's native CommentThread objects (in-memory),
 * keeping them in sync with the persisted ThreadStore.
 */
class CommentController {
    constructor(store, onThreadCreated, onThreadUpdated) {
        this.store = store;
        this.onThreadCreated = onThreadCreated;
        this.onThreadUpdated = onThreadUpdated;
        // Map from Thread.id → vscode.CommentThread
        this.vsThreads = new Map();
        this.controller = vscode.comments.createCommentController('code-threads', 'Code Threads');
        this.controller.commentingRangeProvider = {
            provideCommentingRanges(document) {
                return [new vscode.Range(0, 0, document.lineCount - 1, 0)];
            },
        };
        this.controller.options = {
            prompt: 'Ask a question about this code...',
            placeHolder: 'What would you like to know?',
        };
    }
    /** Restore all persisted threads as VS Code CommentThread objects */
    restoreAll() {
        for (const thread of this.store.getAll()) {
            this.renderThread(thread);
        }
    }
    /** Restore threads for a specific file when it opens */
    restoreForUri(uri) {
        const threads = this.store.getByUri(uri.toString());
        for (const thread of threads) {
            if (!this.vsThreads.has(thread.id)) {
                this.renderThread(thread);
            }
        }
    }
    /** Create a new thread from the current editor selection */
    createFromSelection(author) {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Select some code first to start a thread.');
            return;
        }
        const selectedText = editor.document.getText(selection);
        vscode.window.showInputBox({
            prompt: 'Ask a question about this code',
            placeHolder: 'What would you like to know?',
        }).then(question => {
            if (!question)
                return;
            const thread = this.store.add({
                uri: editor.document.uri.toString(),
                range: {
                    startLine: selection.start.line,
                    startChar: selection.start.character,
                    endLine: selection.end.line,
                    endChar: selection.end.character,
                },
                selectedText,
                question,
                author,
            });
            this.renderThread(thread);
            this.onThreadCreated(thread);
        });
    }
    /** Reply to an existing thread */
    replyToThread(threadId, body, author) {
        const answer = this.store.addAnswer(threadId, body, author);
        if (!answer)
            return;
        const vsThread = this.vsThreads.get(threadId);
        if (vsThread) {
            const comment = this.makeComment(body, author);
            vsThread.comments = [...vsThread.comments, comment];
        }
        this.onThreadUpdated();
    }
    /** Mark a thread as resolved */
    resolveThread(threadId) {
        this.store.resolve(threadId);
        const vsThread = this.vsThreads.get(threadId);
        if (vsThread) {
            vsThread.state = vscode.CommentThreadState.Resolved;
        }
        this.onThreadUpdated();
    }
    /** Delete a thread */
    deleteThread(threadId) {
        this.store.delete(threadId);
        const vsThread = this.vsThreads.get(threadId);
        if (vsThread) {
            vsThread.dispose();
            this.vsThreads.delete(threadId);
        }
        this.onThreadUpdated();
    }
    dispose() {
        this.controller.dispose();
    }
    renderThread(thread) {
        const uri = vscode.Uri.parse(thread.uri);
        const range = new vscode.Range(thread.range.startLine, thread.range.startChar, thread.range.endLine, thread.range.endChar);
        const comments = [
            this.makeComment(`**${thread.question}**\n\n*Selected: \`${thread.selectedText.slice(0, 80)}${thread.selectedText.length > 80 ? '…' : ''}\`*`, thread.author),
            ...thread.answers.map(a => this.makeComment(a.body, a.author)),
        ];
        const vsThread = this.controller.createCommentThread(uri, range, comments);
        vsThread.label = `Thread`;
        vsThread.collapsibleState = vscode.CommentThreadCollapsibleState.Expanded;
        vsThread.state = thread.resolved
            ? vscode.CommentThreadState.Resolved
            : vscode.CommentThreadState.Unresolved;
        // Store thread ID so commands can reference it
        vsThread.threadId = thread.id;
        this.vsThreads.set(thread.id, vsThread);
    }
    makeComment(body, author) {
        return {
            author: { name: author },
            body: new vscode.MarkdownString(body),
            mode: vscode.CommentMode.Preview,
        };
    }
}
exports.CommentController = CommentController;
//# sourceMappingURL=commentController.js.map