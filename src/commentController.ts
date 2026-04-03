import * as vscode from 'vscode';
import { ThreadStore } from './threadStore';
import { Thread } from './types';

/**
 * Manages VS Code's native CommentThread objects (in-memory),
 * keeping them in sync with the persisted ThreadStore.
 */
export class CommentController {
  private controller: vscode.CommentController;
  // Map from Thread.id → vscode.CommentThread
  private vsThreads = new Map<string, vscode.CommentThread>();

  constructor(
    private readonly store: ThreadStore,
    private readonly onThreadCreated: (thread: Thread) => void,
    private readonly onThreadUpdated: () => void,
  ) {
    this.controller = vscode.comments.createCommentController(
      'code-threads',
      'Code Threads',
    );

    this.controller.commentingRangeProvider = {
      provideCommentingRanges(document: vscode.TextDocument) {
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
  restoreForUri(uri: vscode.Uri) {
    const threads = this.store.getByUri(uri.toString());
    for (const thread of threads) {
      if (!this.vsThreads.has(thread.id)) {
        this.renderThread(thread);
      }
    }
  }

  /** Create a new thread from the current editor selection */
  createFromSelection(author: string) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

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
      if (!question) return;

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
  replyToThread(threadId: string, body: string, author: string) {
    const answer = this.store.addAnswer(threadId, body, author);
    if (!answer) return;

    const vsThread = this.vsThreads.get(threadId);
    if (vsThread) {
      const comment = this.makeComment(body, author);
      vsThread.comments = [...vsThread.comments, comment];
    }

    this.onThreadUpdated();
  }

  /** Mark a thread as resolved */
  resolveThread(threadId: string) {
    this.store.resolve(threadId);
    const vsThread = this.vsThreads.get(threadId);
    if (vsThread) {
      vsThread.state = vscode.CommentThreadState.Resolved;
    }
    this.onThreadUpdated();
  }

  /** Delete a thread */
  deleteThread(threadId: string) {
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

  private renderThread(thread: Thread) {
    const uri = vscode.Uri.parse(thread.uri);
    const range = new vscode.Range(
      thread.range.startLine,
      thread.range.startChar,
      thread.range.endLine,
      thread.range.endChar,
    );

    const comments: vscode.Comment[] = [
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
    (vsThread as any).threadId = thread.id;

    this.vsThreads.set(thread.id, vsThread);
  }

  private makeComment(body: string, author: string): vscode.Comment {
    return {
      author: { name: author },
      body: new vscode.MarkdownString(body),
      mode: vscode.CommentMode.Preview,
    };
  }
}
