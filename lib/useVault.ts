'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { VaultItem, VaultFolder } from './types';
import { supabase, isSupabaseConfigured } from './supabase';

const VAULT_STORAGE_KEY = 'titanpulse_founder_vault_v3';
const VAULT_SESSION_KEY = 'titanpulse_vault_session_v1';
const LEGACY_KEYS = ['titanpulse_founder_vault_v2', 'titanpulse_founder_vault_v1'];

export const DEFAULT_VAULT_FOLDERS: VaultFolder[] = [
  'Pitch Deck',
  'AI Stack',
  'Competitors',
  'Executive Briefings',
  'General',
];

const DEFAULT_ITEMS: VaultItem[] = [
  {
    id: 'vault-init-1',
    user_id: 'guest-session',
    entity_type: 'launch',
    entity_id: 'launch-001',
    folder_name: 'Pitch Deck',
    tags: ['Hardware', 'NVIDIA', 'Capex'],
    title: 'Jensen Huang: NVIDIA Vera Rubin Ultra 1000',
    subtitle: 'NVIDIA • 100-Petaflop Single-Rack AI Foundry',
    notes: 'Key comparable for sovereign compute cost model in our Series A deck.',
    metadata: {
      source: 'NVIDIA Keynote',
      pricing: '$3.4M per rack',
      impact: 'Hyperscaler capex benchmark',
    },
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  },
  {
    id: 'vault-init-2',
    user_id: 'guest-session',
    entity_type: 'playbook',
    entity_id: 'val-003',
    folder_name: 'AI Stack',
    tags: ['DevTools', 'Under-25', 'PLG'],
    title: 'Cursor (Anysphere) Growth Playbook',
    subtitle: 'Tactical Teardown: $2.5B Valuation • $55M+ ARR',
    notes: 'Study their C++ shadow workspace architecture and viral X video loops.',
    metadata: {
      wedge: 'VS Code fork with inline multi-file tab completion',
      unit_economics: '79% GM • Profitable',
    },
    created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
  },
];

function getOrCreateSessionKey(): string {
  try {
    const existing = localStorage.getItem(VAULT_SESSION_KEY);
    if (existing) return existing;
    const generated = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VAULT_SESSION_KEY, generated);
    return generated;
  } catch {
    return 'guest-session';
  }
}

export function useVault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [isLoaded, setIsLoaded] = useState(false);
  const sessionKeyRef = useRef<string>('guest-session');

  useEffect(() => {
    const sessionKey = getOrCreateSessionKey();
    sessionKeyRef.current = sessionKey;

    try {
      let stored = localStorage.getItem(VAULT_STORAGE_KEY);
      if (!stored) {
        for (const key of LEGACY_KEYS) {
          stored = localStorage.getItem(key);
          if (stored) break;
        }
      }
      if (stored) {
        const parsed = JSON.parse(stored) as VaultItem[];
        setItems(parsed);
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(parsed));
      } else {
        setItems(DEFAULT_ITEMS);
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(DEFAULT_ITEMS));
      }
    } catch {
      setItems(DEFAULT_ITEMS);
    }
    setIsLoaded(true);

    if (isSupabaseConfigured && supabase) {
      supabase
        .from('founder_vault')
        .select('*')
        .eq('session_key', sessionKey)
        .order('created_at', { ascending: false })
        .then(({ data, error }) => {
          if (!error && data && data.length > 0) {
            setItems((prev) => {
              const existingIds = new Set(prev.map((i) => i.entity_id));
              const remoteMapped: VaultItem[] = data
                .filter((row: Record<string, unknown>) => !existingIds.has(String(row.entity_id)))
                .map((row: Record<string, unknown>) => ({
                  id: String(row.id),
                  user_id: String(row.user_id || sessionKey),
                  entity_type: (row.entity_type as VaultItem['entity_type']) || 'launch',
                  entity_id: String(row.entity_id),
                  folder_name: String(row.folder_name || 'General'),
                  tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
                  title: String(row.title || 'Saved Intelligence'),
                  subtitle: String(row.subtitle || ''),
                  notes: row.notes ? String(row.notes) : undefined,
                  metadata:
                    row.metadata && typeof row.metadata === 'object'
                      ? (row.metadata as VaultItem['metadata'])
                      : undefined,
                  created_at: String(row.created_at || new Date().toISOString()),
                }));
              return remoteMapped.length > 0 ? [...prev, ...remoteMapped] : prev;
            });
          }
        });
    }
  }, []);

  const saveToStorage = useCallback((newItems: VaultItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(newItems));
    } catch (e) {
      console.error('Failed to persist vault items', e);
    }
  }, []);

  const addItem = useCallback(
    (item: Omit<VaultItem, 'id' | 'created_at' | 'user_id'>) => {
      const sessionKey = sessionKeyRef.current;
      const newItem: VaultItem = {
        ...item,
        tags: item.tags ?? [],
        id: `vault-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        user_id: sessionKey,
        created_at: new Date().toISOString(),
      };

      setItems((prev) => {
        const updated = [newItem, ...prev];
        try {
          localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      if (isSupabaseConfigured && supabase) {
        supabase
          .from('founder_vault')
          .insert([
            {
              session_key: sessionKey,
              entity_type: item.entity_type,
              entity_id: item.entity_id,
              folder_name: item.folder_name,
              title: item.title,
              subtitle: item.subtitle,
              tags: item.tags ?? [],
              metadata: item.metadata ?? {},
              notes: item.notes || '',
            },
          ])
          .then(() => undefined, () => undefined);
      }

      return newItem;
    },
    []
  );

  const removeItem = useCallback((id: string) => {
    let removedEntityId: string | null = null;
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) removedEntityId = target.entity_id;
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    if (isSupabaseConfigured && supabase && removedEntityId) {
      supabase
        .from('founder_vault')
        .delete()
        .eq('session_key', sessionKeyRef.current)
        .eq('entity_id', removedEntityId)
        .then(() => undefined, () => undefined);
    }
  }, []);

  const updateItem = useCallback(
    (id: string, patch: Partial<Pick<VaultItem, 'folder_name' | 'notes' | 'tags'>>) => {
      let targetEntityId: string | null = null;
      setItems((prev) => {
        const updated = prev.map((item) => {
          if (item.id === id) {
            targetEntityId = item.entity_id;
            return { ...item, ...patch };
          }
          return item;
        });
        try {
          localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      if (isSupabaseConfigured && supabase && targetEntityId) {
        supabase
          .from('founder_vault')
          .update(patch)
          .eq('session_key', sessionKeyRef.current)
          .eq('entity_id', targetEntityId)
          .then(() => undefined, () => undefined);
      }
    },
    []
  );

  const isBookmarked = useCallback(
    (entityId: string) => items.some((item) => item.entity_id === entityId),
    [items]
  );

  const toggleBookmark = useCallback(
    (
      entityId: string,
      entityType: 'launch' | 'valuation' | 'playbook',
      title: string,
      subtitle: string,
      folderName: VaultFolder = 'Pitch Deck',
      metadata?: VaultItem['metadata'],
      tags?: string[]
    ): 'added' | 'removed' => {
      const existing = items.find((i) => i.entity_id === entityId);
      if (existing) {
        removeItem(existing.id);
        return 'removed';
      }
      addItem({
        entity_id: entityId,
        entity_type: entityType,
        title,
        subtitle,
        folder_name: folderName,
        tags,
        metadata,
      });
      return 'added';
    },
    [items, removeItem, addItem]
  );

  const exportAsJSON = useCallback(() => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(items, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `TitanPulse_Executive_Vault_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [items]);

  const exportAsMarkdown = useCallback(() => {
    let md = `# TITANPULSE // EXECUTIVE INTELLIGENCE DOSSIER\n`;
    md += `*Generated: ${new Date().toUTCString()}*\n\n`;
    md += `Total Vault Items: ${items.length}\n\n---\n\n`;

    const folders = Array.from(new Set(items.map((i) => i.folder_name)));
    for (const folder of folders) {
      md += `## Folder: ${folder}\n\n`;
      const folderItems = items.filter((i) => i.folder_name === folder);
      for (const item of folderItems) {
        md += `### ${item.title}\n`;
        md += `**Category**: \`${item.entity_type.toUpperCase()}\` | **Saved**: ${new Date(item.created_at).toLocaleDateString()}`;
        if (item.tags && item.tags.length > 0) {
          md += ` | **Tags**: ${item.tags.map((t) => `#${t}`).join(' ')}`;
        }
        md += `\n\n> ${item.subtitle}\n\n`;
        if (item.notes) {
          md += `**Executive Notes**:\n${item.notes}\n\n`;
        }
        if (item.metadata && Object.keys(item.metadata).length > 0) {
          md += `**Key Intelligence Metrics**:\n`;
          for (const [k, v] of Object.entries(item.metadata)) {
            if (v !== undefined) {
              md += `- **${k}**: ${v}\n`;
            }
          }
          md += `\n`;
        }
        md += `---\n\n`;
      }
    }

    const dataStr = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(md);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `TitanPulse_Dossier_${new Date().toISOString().slice(0, 10)}.md`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }, [items]);

  const printBriefing = useCallback(() => {
    window.print();
  }, []);

  const allFolders = Array.from(
    new Set<string>([...DEFAULT_VAULT_FOLDERS, ...items.map((i) => i.folder_name)])
  );

  const allTags = Array.from(new Set<string>(items.flatMap((i) => i.tags ?? [])));

  return {
    items,
    itemCount: items.length,
    isOpen,
    setIsOpen,
    selectedFolder,
    setSelectedFolder,
    selectedTag,
    setSelectedTag,
    allFolders,
    allTags,
    addItem,
    removeItem,
    updateItem,
    saveToStorage,
    isBookmarked,
    toggleBookmark,
    exportAsJSON,
    exportAsMarkdown,
    printBriefing,
    isLoaded,
  };
}
