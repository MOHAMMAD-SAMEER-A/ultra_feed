'use client';

import React, { useState } from 'react';
import { useVault } from '@/lib/useVault';
import {
  Bookmark,
  X,
  Folder,
  Download,
  FileText,
  Printer,
  Trash2,
  ChevronRight,
  Copy,
  Check,
  Tag,
  Plus,
} from 'lucide-react';
import { VaultItem } from '@/lib/types';
import { copyToClipboard, formatRelativeTime } from '@/lib/format';
import { useRelativeNow, useLockBodyScroll } from '@/lib/hooks';

interface FounderVaultProps {
  vault: ReturnType<typeof useVault>;
}

export const FounderVault: React.FC<FounderVaultProps> = ({ vault }) => {
  const {
    items,
    itemCount,
    isOpen,
    setIsOpen,
    selectedFolder,
    setSelectedFolder,
    selectedTag,
    setSelectedTag,
    allFolders,
    allTags,
    removeItem,
    updateItem,
    exportAsJSON,
    exportAsMarkdown,
    printBriefing,
  } = vault;

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState<Record<string, string>>({});
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const now = useRelativeNow(30000);

  useLockBodyScroll(isOpen);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen]);

  const folders = ['All', ...allFolders];

  const filteredItems = items.filter((item) => {
    const folderMatch = selectedFolder === 'All' || item.folder_name === selectedFolder;
    const tagMatch = selectedTag === 'All' || (item.tags ?? []).includes(selectedTag);
    return folderMatch && tagMatch;
  });

  const handleCopyText = async (item: VaultItem) => {
    const text = `${item.title}\n${item.subtitle}\nFolder: ${item.folder_name}\n${item.notes ? `Notes: ${item.notes}` : ''}`;
    const copiedOk = await copyToClipboard(text);
    if (!copiedOk) return;
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddTag = (item: VaultItem) => {
    const raw = (newTagInput[item.id] || '').trim();
    if (!raw) return;
    const current = item.tags ?? [];
    if (!current.includes(raw)) {
      updateItem(item.id, { tags: [...current, raw] });
    }
    setNewTagInput((prev) => ({ ...prev, [item.id]: '' }));
  };

  const handleRemoveTag = (item: VaultItem, tag: string) => {
    updateItem(item.id, { tags: (item.tags ?? []).filter((t) => t !== tag) });
  };

  const handleAssignCustomFolder = () => {
    const cleaned = newFolderName.trim();
    if (!cleaned) return;
    setSelectedFolder(cleaned);
    setNewFolderName('');
    setShowNewFolder(false);
  };

  return (
    <>
      {/* Floating Trigger Pill */}
      <div className="fixed bottom-6 right-6 z-40 print:hidden">
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-3 rounded-full border border-[#e4e4e7] bg-[#0a0a0a] px-4 py-2.5 text-white shadow-xl transition-transform hover:scale-105 active:scale-95 dark:border-[#27272a] dark:bg-white dark:text-[#0a0a0a]"
          aria-label="Open Founder Vault"
        >
          <div className="relative flex items-center justify-center">
            <Bookmark className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full bg-white px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-white">
                {itemCount}
              </span>
            )}
          </div>
          <div className="text-left font-mono text-xs">
            <span className="font-bold">Founder Vault</span>
            <span className="ml-1.5 text-[11px] opacity-70">({itemCount})</span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 opacity-70 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200 print:hidden"
        />
      )}

      {/* Slide-over Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Founder Vault"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-xl transform flex-col border-l border-[#e4e4e7] bg-white text-[#0a0a0a] shadow-2xl transition-transform duration-300 ease-out dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-white print:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#e4e4e7] bg-[#fafafa] p-6 dark:border-[#27272a] dark:bg-[#111113]">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0a0a0a] dark:bg-white" />
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                Executive Storage Terminal
              </h2>
            </div>
            <h1 className="font-display mt-1 flex items-center gap-2.5 text-xl font-bold tracking-tight">
              Founder Vault
              <span className="rounded-md border border-[#e4e4e7] bg-white px-2 py-0.5 font-mono text-xs font-semibold dark:border-[#27272a] dark:bg-[#18181b]">
                {itemCount} saved
              </span>
            </h1>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-[#52525b] transition-colors hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white"
            title="Close Drawer (ESC)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Export Engine */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-[#e4e4e7] bg-white px-6 py-3 dark:border-[#27272a] dark:bg-[#0a0a0a]">
          <span className="whitespace-nowrap font-mono text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
            Export Dossier:
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={exportAsMarkdown}
              className="flex items-center gap-1.5 rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-3 py-1.5 font-mono text-xs font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white dark:hover:border-white/50"
              title="Download Markdown dossier"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Markdown</span>
            </button>
            <button
              onClick={exportAsJSON}
              className="flex items-center gap-1.5 rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-3 py-1.5 font-mono text-xs font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white dark:hover:border-white/50"
              title="Download raw JSON"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>
            <button
              onClick={printBriefing}
              className="flex items-center gap-1.5 rounded-lg bg-[#0a0a0a] px-3.5 py-1.5 font-mono text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0a0a0a]"
              title="Print / Export PDF executive memo"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>PDF / Print</span>
            </button>
          </div>
        </div>

        {/* Folder Filter Bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-[#e4e4e7] bg-[#fafafa] px-6 py-3 font-mono text-xs dark:border-[#27272a] dark:bg-[#111113]">
          {folders.map((folder) => {
            const count =
              folder === 'All'
                ? items.length
                : items.filter((i) => i.folder_name === folder).length;
            const active = selectedFolder === folder;
            return (
              <button
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                    : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a]/40 hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {folder} ({count})
              </button>
            );
          })}
          {showNewFolder ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAssignCustomFolder()}
                placeholder="Folder name..."
                className="w-28 rounded border border-[#e4e4e7] bg-white px-2 py-1 text-xs dark:border-[#27272a] dark:bg-[#0a0a0a]"
                autoFocus
              />
              <button
                onClick={handleAssignCustomFolder}
                className="rounded bg-[#0a0a0a] px-2 py-1 text-[10px] font-bold text-white dark:bg-white dark:text-[#0a0a0a]"
              >
                ADD
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewFolder(true)}
              className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-[#d4d4d8] px-2.5 py-1.5 text-[11px] text-[#71717a] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#3f3f46] dark:hover:border-white dark:hover:text-white"
            >
              <Plus className="h-3 w-3" /> Folder
            </button>
          )}
        </div>

        {/* Tag Filter Strip */}
        {allTags.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#e4e4e7] bg-white px-6 py-2 font-mono text-[10px] dark:border-[#27272a] dark:bg-[#0a0a0a]">
            <Tag className="h-3 w-3 flex-shrink-0 text-[#71717a]" />
            <button
              onClick={() => setSelectedTag('All')}
              className={`rounded px-2 py-0.5 ${
                selectedTag === 'All'
                  ? 'bg-[#0a0a0a] font-bold text-white dark:bg-white dark:text-[#0a0a0a]'
                  : 'text-[#71717a] hover:text-[#0a0a0a] dark:hover:text-white'
              }`}
            >
              ALL TAGS
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`whitespace-nowrap rounded border px-2 py-0.5 ${
                  selectedTag === tag
                    ? 'border-[#0a0a0a] bg-[#0a0a0a] font-bold text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                    : 'border-[#e4e4e7] text-[#52525b] dark:border-[#27272a] dark:text-zinc-400'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Saved Items List */}
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-6">
          {filteredItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#d4d4d8] p-6 text-center font-mono text-[#71717a] dark:border-[#27272a]">
              <Bookmark className="mb-2 h-8 w-8 opacity-40" />
              <p className="text-sm font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                Vault Folder Empty
              </p>
              <p className="mt-1 max-w-xs text-xs">
                Click the bookmark icon on any CEO drop, valuation comp, or founder playbook to save
                it into this folder.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 transition-colors hover:border-[#0a0a0a]/40 dark:border-[#27272a] dark:bg-[#111113] dark:hover:border-white/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0a0a0a] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white dark:bg-white dark:text-[#0a0a0a]">
                      {item.entity_type}
                    </span>
                    <label className="flex items-center gap-1 font-mono text-[11px] text-[#52525b] dark:text-zinc-400">
                      <Folder className="h-3 w-3" />
                      <select
                        value={item.folder_name}
                        onChange={(e) => updateItem(item.id, { folder_name: e.target.value })}
                        aria-label="Change folder"
                        className="rounded border border-transparent bg-transparent py-0.5 text-[11px] font-medium hover:border-[#e4e4e7] focus:border-[#0a0a0a] focus:outline-none dark:hover:border-[#27272a] dark:focus:border-white"
                      >
                        {allFolders.map((f) => (
                          <option key={f} value={f} className="bg-white text-[#0a0a0a] dark:bg-[#111113] dark:text-white">
                            {f}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCopyText(item)}
                      className="rounded p-1.5 text-[#71717a] hover:bg-[#e4e4e7] hover:text-[#0a0a0a] dark:hover:bg-[#27272a] dark:hover:text-white"
                      title="Copy to clipboard"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="rounded p-1.5 text-[#71717a] hover:bg-red-500/10 hover:text-red-500"
                      title="Delete entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-display mt-2 text-sm font-bold text-[#0a0a0a] dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#52525b] dark:text-zinc-400">
                  {item.subtitle}
                </p>

                {/* Tags */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  {(item.tags ?? []).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded border border-[#e4e4e7] bg-white px-2 py-0.5 text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-200"
                    >
                      #{t}
                      <button
                        onClick={() => handleRemoveTag(item, t)}
                        aria-label={`Remove tag ${t}`}
                        className="opacity-60 hover:opacity-100"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={newTagInput[item.id] || ''}
                      onChange={(e) =>
                        setNewTagInput((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTag(item)}
                      placeholder="+ tag"
                      className="w-16 rounded border border-dashed border-[#d4d4d8] bg-transparent px-1.5 py-0.5 text-[10px] focus:border-[#0a0a0a] focus:outline-none dark:border-[#3f3f46] dark:focus:border-white"
                    />
                  </div>
                </div>

                {item.notes && (
                  <div className="mt-3 rounded-lg border-l-2 border-[#0a0a0a] bg-white p-3 font-mono text-xs text-[#52525b] dark:border-white dark:bg-[#0a0a0a] dark:text-zinc-300">
                    <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#0a0a0a] dark:text-white">
                      Executive Notes
                    </span>
                    {item.notes}
                  </div>
                )}

                {item.metadata && Object.keys(item.metadata).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#e4e4e7] pt-2.5 font-mono text-[11px] text-[#71717a] dark:border-[#27272a] dark:text-zinc-400">
                    {Object.entries(item.metadata).map(([key, value]) =>
                      value !== undefined ? (
                        <span
                          key={key}
                          className="rounded border border-[#e4e4e7] bg-white px-2 py-0.5 dark:border-[#27272a] dark:bg-[#0a0a0a]"
                        >
                          <strong className="text-[#0a0a0a] dark:text-white">{key}:</strong>{' '}
                          {String(value)}
                        </span>
                      ) : null
                    )}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-[#71717a]">
                  <span>Saved {now === null ? '—' : formatRelativeTime(item.created_at, now)}</span>
                  <span>ID: {item.id.slice(0, 12)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        <div className="flex items-center justify-between border-t border-[#e4e4e7] bg-[#fafafa] p-4 font-mono text-[11px] text-[#71717a] dark:border-[#27272a] dark:bg-[#111113]">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            <span>LOCAL-FIRST + SUPABASE SYNC</span>
          </div>
          <span className="font-bold text-[#0a0a0a] dark:text-white">TITANPULSE VAULT</span>
        </div>
      </div>
    </>
  );
};
