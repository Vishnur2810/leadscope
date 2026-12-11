import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Role, ServiceCategory, User } from '../types';

export function AdminPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [uRes, cRes] = await Promise.all([api.getUsers(), api.getCategories()]);
      setUsers(uRes.users);
      setCategories(cRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load settings. Reload the page to try again.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: string, role: Role) => {
    setError(null);
    try {
      await api.updateUser(userId, { role });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the role. Check your connection and try again.');
    }
  };

  const handleToggleActive = async (u: User) => {
    setError(null);
    try {
      await api.updateUser(u.id, { isActive: !u.isActive });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the account. Try again.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setError(null);
    try {
      await api.createCategory({ name: catName, description: catDesc });
      setCatName('');
      setCatDesc('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the category. Try again.');
    }
  };

  const handleDeleteCategory = async (cat: ServiceCategory) => {
    const n = cat.leadCount ?? 0;
    const msg =
      n > 0
        ? `Delete "${cat.name}"? It is tagged on ${n} lead${n === 1 ? '' : 's'}; those tags will be removed. This can't be undone.`
        : `Delete "${cat.name}"? This can't be undone.`;
    if (!window.confirm(msg)) return;
    setError(null);
    try {
      await api.deleteCategory(cat.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the category. Try again.');
    }
  };

  return (
    <div>
      <PageHeader title="Settings" description="Manage who can use LeadScope and the service categories leads are tagged with" />

      {error && <div role="alert" className="mb-4 rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] text-bad">{error}</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Team members</h2>
              <p className="panel-sub">Researchers add leads, reviewers verify them, admins manage settings</p>
            </div>
          </div>
          <ul className="divide-y divide-line">
            {users.map((u) => {
              const isMe = me?.id === u.id;
              return (
                <li key={u.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 ${u.isActive ? '' : 'opacity-60'}`}>
                  <div className="min-w-0">
                    <p className="font-medium">
                      {u.name}
                      {isMe && <span className="ml-2 text-[12px] font-normal text-fg-muted">(you)</span>}
                      {!u.isActive && <span className="ml-2 text-[12px] font-normal text-bad">Deactivated</span>}
                    </p>
                    <p className="truncate text-[13px] text-fg-muted">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      disabled={isMe}
                      title={isMe ? "You can't change your own role" : undefined}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                      className="input w-auto py-2"
                      aria-label={`Role for ${u.name}`}
                    >
                      <option value="RESEARCHER">Researcher</option>
                      <option value="REVIEWER">Reviewer</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <button
                      type="button"
                      disabled={isMe}
                      title={isMe ? "You can't deactivate your own account" : undefined}
                      onClick={() => handleToggleActive(u)}
                      className={u.isActive ? 'btn-ghost py-2' : 'btn-secondary py-2'}
                    >
                      {u.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Service categories</h2>
              <p className="panel-sub">The services a lead might need from BASIXERA TECH</p>
            </div>
          </div>
          <form onSubmit={handleCreateCategory} className="grid grid-cols-1 gap-2 border-b border-line px-5 py-4 sm:grid-cols-[1fr_1.4fr_auto]">
            <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category name" aria-label="Category name" className="input" />
            <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Short description (optional)" aria-label="Description" className="input" />
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add category
            </button>
          </form>
          <ul className="divide-y divide-line">
            {categories.map((cat) => (
              <li key={cat.id} className="flex items-start justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {cat.name} <span className="text-[13px] font-normal text-fg-muted">· {cat.leadCount ?? 0} leads</span>
                  </p>
                  {cat.description && <p className="text-[13px] text-fg-muted">{cat.description}</p>}
                </div>
                <button type="button" onClick={() => handleDeleteCategory(cat)} className="rounded-lg p-2 text-fg-faint hover:bg-bad-soft hover:text-bad" aria-label={`Delete ${cat.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
