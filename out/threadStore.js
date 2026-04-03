"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThreadStore = void 0;
const crypto_1 = require("crypto");
const STORAGE_KEY = 'codeThreads.threads';
class ThreadStore {
    constructor(workspaceState) {
        this.workspaceState = workspaceState;
        this.threads = [];
        this.threads = workspaceState.get(STORAGE_KEY, []);
    }
    getAll() {
        return this.threads;
    }
    getByUri(uri) {
        return this.threads.filter(t => t.uri === uri);
    }
    get(id) {
        return this.threads.find(t => t.id === id);
    }
    add(thread) {
        const newThread = {
            ...thread,
            id: (0, crypto_1.randomUUID)(),
            answers: [],
            createdAt: Date.now(),
            resolved: false,
        };
        this.threads.push(newThread);
        this.persist();
        return newThread;
    }
    addAnswer(threadId, body, author) {
        const thread = this.get(threadId);
        if (!thread)
            return undefined;
        const answer = {
            id: (0, crypto_1.randomUUID)(),
            body,
            author,
            createdAt: Date.now(),
        };
        thread.answers.push(answer);
        this.persist();
        return answer;
    }
    resolve(threadId) {
        const thread = this.get(threadId);
        if (thread) {
            thread.resolved = true;
            this.persist();
        }
    }
    delete(threadId) {
        this.threads = this.threads.filter(t => t.id !== threadId);
        this.persist();
    }
    persist() {
        this.workspaceState.update(STORAGE_KEY, this.threads);
    }
}
exports.ThreadStore = ThreadStore;
//# sourceMappingURL=threadStore.js.map