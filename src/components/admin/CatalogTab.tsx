import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import type { Locale } from '../../shared/i18n';
import { formatUzs } from '../../shared/validation';
import type { AdminCategory, AdminProduct } from '../../types/store';
import { adminFetch } from './AdminApi';

const LOCALES: Locale[] = ['ru', 'uz', 'en'];

function emptyProductForm(defaultCategoryId: number) {
  return {
    id: null as number | null,
    slug: '',
    sku: '',
    categoryId: defaultCategoryId,
    priceUzs: 0,
    inStock: true,
    isFeatured: false,
    isDemo: false,
    isActive: true,
    bladeSizeInches: '',
    steelType: '',
    purpose: 'cutting' as 'cutting' | 'thinning' | 'combs' | 'accessories',
    handleType: '',
    sortOrder: 0,
    images: [] as Array<{ url: string; alt: string; sortOrder: number }>,
    translations: LOCALES.map((locale) => ({
      locale,
      name: '',
      shortDescription: '',
      description: '',
      warrantyNote: '',
      seoTitle: '',
      seoDescription: '',
      specsJson: [] as Array<{ label: string; value: string }>,
    })),
  };
}

export function CatalogTab({ onMutated }: { onMutated: () => void }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [editingProd, setEditingProd] = useState<ReturnType<typeof emptyProductForm> | null>(null);
  const [activeTransLocale, setActiveTransLocale] = useState<Locale>('ru');
  const [uploading, setUploading] = useState(false);

  // Category quick form
  const [catSlug, setCatSlug] = useState('');
  const [catRu, setCatRu] = useState('');
  const [catUz, setCatUz] = useState('');
  const [catEn, setCatEn] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, cats] = await Promise.all([
        adminFetch<AdminProduct[]>('/api/admin/products'),
        adminFetch<AdminCategory[]>('/api/admin/categories'),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const startEditProduct = (prod: AdminProduct) => {
    setEditingProd({
      id: prod.id,
      slug: prod.slug,
      sku: prod.sku,
      categoryId: prod.categoryId,
      priceUzs: prod.priceUzs,
      inStock: prod.inStock,
      isFeatured: prod.isFeatured,
      isDemo: prod.isDemo,
      isActive: prod.isActive,
      bladeSizeInches: prod.bladeSizeInches,
      steelType: prod.steelType,
      purpose: prod.purpose,
      handleType: prod.handleType,
      sortOrder: prod.sortOrder,
      images: prod.images.map((img, i) => ({
        url: img.url,
        alt: img.alt,
        sortOrder: img.sortOrder ?? i,
      })),
      translations: LOCALES.map((loc) => {
        const found = prod.translations.find((tr) => tr.locale === loc);
        return {
          locale: loc,
          name: found?.name ?? '',
          shortDescription: found?.shortDescription ?? '',
          description: found?.description ?? '',
          warrantyNote: found?.warrantyNote ?? '',
          seoTitle: found?.seoTitle ?? '',
          seoDescription: found?.seoDescription ?? '',
          specsJson: found?.specsJson ?? [],
        };
      }),
    });
  };

  const handleUploadImage = async (file: File) => {
    if (!editingProd) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const uploaded = await adminFetch<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setEditingProd((current) => {
        if (!current) return current;
        return {
          ...current,
          images: [
            ...current.images,
            {
              url: uploaded.url,
              alt: current.translations[0]?.name || 'SWORD',
              sortOrder: current.images.length,
            },
          ],
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    setError(null);
    setStatusMsg(null);
    const nonEmptyTranslations = editingProd.translations.filter((tr) => tr.name.trim().length > 0);
    if (nonEmptyTranslations.length === 0) {
      setError('Enter at least one language product name.');
      return;
    }

    const payload = {
      ...editingProd,
      priceUzs: Math.round(Number(editingProd.priceUzs)),
      translations: nonEmptyTranslations,
    };

    try {
      if (editingProd.id) {
        await adminFetch(`/api/admin/products/${editingProd.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setStatusMsg('Product updated.');
      } else {
        await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setStatusMsg('Product created.');
      }
      setEditingProd(null);
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Delete this product? This action cannot be undone.')) return;
    setError(null);
    try {
      await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          slug: catSlug.trim().toLowerCase(),
          sortOrder: categories.length + 1,
          isActive: true,
          translations: [
            { locale: 'ru', name: catRu.trim() },
            { locale: 'uz', name: catUz.trim() || catRu.trim() },
            { locale: 'en', name: catEn.trim() || catRu.trim() },
          ],
        }),
      });
      setCatSlug('');
      setCatRu('');
      setCatUz('');
      setCatEn('');
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    setError(null);
    try {
      await adminFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete category failed');
    }
  };

  if (loading) return <div className="text-sm text-[#5B6068]">Loading catalog...</div>;

  const activeTranslation =
    editingProd?.translations.find((tr) => tr.locale === activeTransLocale) ?? null;

  return (
    <div className="space-y-8">
      {error && (
        <div role="alert" className="p-3.5 border border-[#9B2226]/40 bg-[#9B2226]/5 text-sm text-[#9B2226]">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-3.5 border border-[#2D6A4F]/40 bg-[#2D6A4F]/5 text-sm text-[#2D6A4F]">
          {statusMsg}
        </div>
      )}

      {/* Products Section */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#141619]">Products ({products.length})</h2>
          <button
            type="button"
            disabled={categories.length === 0}
            onClick={() => setEditingProd(emptyProductForm(categories[0]?.id ?? 1))}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>

        {editingProd && (
          <form onSubmit={handleSaveProduct} className="p-5 bg-[#F7F7F5] border border-[#D4D4CF] space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#141619]">
                {editingProd.id ? `Edit Product #${editingProd.id}` : 'New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProd(null)}
                className="text-xs underline text-[#52565E]"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editingProd.slug}
                  onChange={(e) => setEditingProd({ ...editingProd, slug: e.target.value })}
                  placeholder="sword-pro-60"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editingProd.sku}
                  onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                  placeholder="SW-600"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Price (UZS integer) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingProd.priceUzs}
                  onChange={(e) => setEditingProd({ ...editingProd, priceUzs: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Category *</label>
                <select
                  value={editingProd.categoryId}
                  onChange={(e) => setEditingProd({ ...editingProd, categoryId: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.translations[0]?.name || c.slug}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Purpose</label>
                <select
                  value={editingProd.purpose}
                  onChange={(e) =>
                    setEditingProd({
                      ...editingProd,
                      purpose: e.target.value as 'cutting' | 'thinning' | 'combs' | 'accessories',
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                >
                  <option value="cutting">cutting</option>
                  <option value="thinning">thinning</option>
                  <option value="combs">combs</option>
                  <option value="accessories">accessories</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Blade size (inches)</label>
                <input
                  type="text"
                  value={editingProd.bladeSizeInches}
                  onChange={(e) => setEditingProd({ ...editingProd, bladeSizeInches: e.target.value })}
                  placeholder="6.0"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Steel type</label>
                <input
                  type="text"
                  value={editingProd.steelType}
                  onChange={(e) => setEditingProd({ ...editingProd, steelType: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52565E] mb-1">Handle type</label>
                <input
                  type="text"
                  value={editingProd.handleType}
                  onChange={(e) => setEditingProd({ ...editingProd, handleType: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProd.inStock}
                  onChange={(e) => setEditingProd({ ...editingProd, inStock: e.target.checked })}
                />
                <span>In stock</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProd.isFeatured}
                  onChange={(e) => setEditingProd({ ...editingProd, isFeatured: e.target.checked })}
                />
                <span>Featured on Home</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProd.isActive}
                  onChange={(e) => setEditingProd({ ...editingProd, isActive: e.target.checked })}
                />
                <span>Active (visible)</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingProd.isDemo}
                  onChange={(e) => setEditingProd({ ...editingProd, isDemo: e.target.checked })}
                />
                <span>Demo marker</span>
              </label>
            </div>

            {/* Multilingual editor */}
            <div className="border-t border-[#D4D4CF] pt-4 space-y-3">
              <div className="flex items-center gap-2">
                {LOCALES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setActiveTransLocale(loc)}
                    className={`px-3 py-1.5 text-xs font-mono uppercase border ${
                      activeTransLocale === loc
                        ? 'bg-[#141619] text-white border-[#141619]'
                        : 'bg-white text-[#141619] border-[#D4D4CF]'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              {activeTranslation && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#52565E] mb-1">
                      Product Name ({activeTransLocale.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={activeTranslation.name}
                      onChange={(e) =>
                        setEditingProd({
                          ...editingProd,
                          translations: editingProd.translations.map((tr) =>
                            tr.locale === activeTransLocale ? { ...tr, name: e.target.value } : tr
                          ),
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52565E] mb-1">
                      Short Description ({activeTransLocale.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={activeTranslation.shortDescription}
                      onChange={(e) =>
                        setEditingProd({
                          ...editingProd,
                          translations: editingProd.translations.map((tr) =>
                            tr.locale === activeTransLocale
                              ? { ...tr, shortDescription: e.target.value }
                              : tr
                          ),
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52565E] mb-1">
                      Full Description ({activeTransLocale.toUpperCase()})
                    </label>
                    <textarea
                      rows={3}
                      value={activeTranslation.description}
                      onChange={(e) =>
                        setEditingProd({
                          ...editingProd,
                          translations: editingProd.translations.map((tr) =>
                            tr.locale === activeTransLocale
                              ? { ...tr, description: e.target.value }
                              : tr
                          ),
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CF]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Images upload */}
            <div className="border-t border-[#D4D4CF] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-[#141619]">Product Images</span>
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-white border border-[#D4D4CF] cursor-pointer hover:border-[#141619]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload JPEG/PNG/WebP'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadImage(f);
                    }}
                  />
                </label>
              </div>
              {editingProd.images.map((img, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={img.url}
                    onChange={(e) =>
                      setEditingProd({
                        ...editingProd,
                        images: editingProd.images.map((im, i) =>
                          i === idx ? { ...im, url: e.target.value } : im
                        ),
                      })
                    }
                    className="flex-1 px-2.5 py-1.5 bg-white border border-[#D4D4CF] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProd({
                        ...editingProd,
                        images: editingProd.images.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-[#9B2226]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white hover:bg-[#2A2D33]"
            >
              Save Product
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E2DE] text-xs text-[#5B6068]">
                <th className="py-2.5 pr-4">SKU</th>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Price</th>
                <th className="py-2.5 pr-4">State</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC]">
              {products.map((p) => {
                const ruName = p.translations.find((tr) => tr.locale === 'ru')?.name || p.translations[0]?.name || p.sku;
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{p.sku}</td>
                    <td className="py-3 pr-4 font-medium">
                      {p.isDemo && <span className="font-mono text-xs text-[#9A4A12] mr-2">[DEMO]</span>}
                      {ruName}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums">{formatUzs(p.priceUzs)}</td>
                    <td className="py-3 pr-4 text-xs text-[#52565E]">
                      {p.inStock ? 'In stock' : 'Out'} · {p.isActive ? 'Visible' : 'Hidden'}
                    </td>
                    <td className="py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="text-xs underline text-[#141619]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p.id)}
                        className="text-xs underline text-[#9B2226]"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Categories Section */}
      <div className="bg-white border border-[#E2E2DE] p-6 space-y-5">
        <h2 className="text-lg font-bold text-[#141619]">Categories ({categories.length})</h2>
        <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <input
            type="text"
            required
            value={catSlug}
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="slug (e.g. barber-razors)"
            className="px-3 py-2 text-xs bg-[#F7F7F5] border border-[#D4D4CF] font-mono"
          />
          <input
            type="text"
            required
            value={catRu}
            onChange={(e) => setCatRu(e.target.value)}
            placeholder="Название (RU)"
            className="px-3 py-2 text-xs bg-[#F7F7F5] border border-[#D4D4CF]"
          />
          <input
            type="text"
            value={catUz}
            onChange={(e) => setCatUz(e.target.value)}
            placeholder="Nomi (UZ)"
            className="px-3 py-2 text-xs bg-[#F7F7F5] border border-[#D4D4CF]"
          />
          <input
            type="text"
            value={catEn}
            onChange={(e) => setCatEn(e.target.value)}
            placeholder="Name (EN)"
            className="px-3 py-2 text-xs bg-[#F7F7F5] border border-[#D4D4CF]"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[#141619] text-white"
          >
            Add Category
          </button>
        </form>

        <ul className="divide-y divide-[#F0F0EC] text-sm">
          {categories.map((c) => (
            <li key={c.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-[#5B6068] mr-3">{c.slug}</span>
                <span className="font-medium">
                  {c.translations.map((tr) => `${tr.locale.toUpperCase()}: ${tr.name}`).join(' · ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleDeleteCategory(c.id)}
                className="text-xs underline text-[#9B2226]"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
