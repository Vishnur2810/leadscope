import React, { useEffect, useState } from 'react';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { RoleBadge } from '../components/Badges';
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
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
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
      setError(err instanceof Error ? err.message : 'Failed to update user role.');
    }
  };

  const handleToggleActive = async (u: User) => {
    setError(null);
    try {
      await api.updateUser(u.id, { isActive: !u.isActive });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user status.');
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
      setError(err instanceof Error ? err.message : 'Failed to create category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const cat = categories.find((c) => c.id === id);
    const n = cat?.leadCount ?? 0;
    if (
      !window.confirm(
        n > 0
          ? `Delete "${cat?.name}"? It is tagged on ${n} lead${n === 1 ? '' : 's'}; those tags will be removed. This cannot be undone.`
          : `Delete "${cat?.name}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setError(null);
    try {
      await api.deleteCategory(id);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C9BFA8] pb-4">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C541A]">
          <Shield className="h-3.5 w-3.5" />
          04 // BUREAU CLEARANCE
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#1B1714]">
          RBAC &amp; Service Taxonomy
        </h1>
      </div>

      {error && (
        <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-4 py-3 font-mono text-xs text-[#823628]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="bureau-panel border-t-4 border-t-[#2E5A88] p-6">
          <h2 className="border-b border-[#D7CFC0] pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2E5A88]">
            Operator Accounts &amp; Roles
          </h2>
          <div className="mt-2 divide-y divide-[#E2DBD0] text-xs">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-[#1B1714]">{u.name}</span>
                    <span className="rounded-full bg-[#1B1714] px-1 py-0.5">
                      <RoleBadge role={u.role} />
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#6B6254]">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={u.role}
                    disabled={me?.id === u.id}
                    title={me?.id === u.id ? 'You cannot change your own role' : undefined}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                    className="bureau-input px-2.5 py-1.5 font-mono text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="RESEARCHER">RESEARCHER</option>
                    <option value="REVIEWER">REVIEWER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <button
                    type="button"
                    disabled={me?.id === u.id}
                    title={me?.id === u.id ? 'You cannot deactivate your own account' : undefined}
                    onClick={() => handleToggleActive(u)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      u.isActive
                        ? 'border-[#A64B3A]/50 bg-[#A64B3A]/10 text-[#823628] hover:bg-[#A64B3A]/20'
                        : 'border-[#4B7465]/50 bg-[#4B7465]/12 text-[#35564A] hover:bg-[#4B7465]/20'
                    }`}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bureau-panel border-t-4 border-t-[#4B7465] p-6">
          <h2 className="border-b border-[#D7CFC0] pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35564A]">
            Service Categories
          </h2>
          <form onSubmit={handleCreateCategory} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New service category..."
              className="bureau-input flex-1 px-3 py-2 text-xs"
            />
            <input
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Short description..."
              className="bureau-input flex-1 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="bureau-btn-primary inline-flex items-center justify-center gap-1 px-3.5 py-2 font-mono text-xs font-bold uppercase"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <ul className="mt-4 divide-y divide-[#E2DBD0] text-xs">
            {categories.map((cat) => (
              <li key={cat.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-display font-bold text-[#1B1714]">
                    {cat.name}{' '}
                    <span className="font-mono text-[11px] font-normal text-[#2E5A88]">
                      ({cat.leadCount ?? 0} leads)
                    </span>
                  </p>
                  {cat.description && <p className="text-[#6B6254]">{cat.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="rounded p-1.5 text-[#7A7162] transition hover:bg-[#A64B3A]/12 hover:text-[#823628]"
                  title="Delete category"
                >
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
