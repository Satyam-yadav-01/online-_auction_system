import { useEffect, useState } from 'react';
import { adminAPI, categoryAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);

  const fetchCategories = () => {
    categoryAPI.getAll({ all: 'true' }).then(({ data }) => setCategories(data.data));
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminAPI.updateCategory(editing, form);
        toast.success('Category updated');
      } else {
        await adminAPI.createCategory(form);
        toast.success('Category created');
      }
      setForm({ name: '', description: '' });
      setEditing(null);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete category?')) return;
    try {
      await adminAPI.deleteCategory(id);
      toast.success('Deleted');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="card p-6 space-y-4 max-w-md">
        <h3 className="font-bold">{editing ? 'Edit Category' : 'Add Category'}</h3>
        <input type="text" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required />
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={2} />
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Create'}</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm({ name: '', description: '' }); }} className="btn-secondary">Cancel</button>}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left p-4">Name</th>
              <th className="text-left p-4">Description</th>
              <th className="text-left p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c._id} className="border-t">
                <td className="p-4 font-medium">{c.name}</td>
                <td className="p-4 text-gray-500">{c.description}</td>
                <td className="p-4 space-x-2">
                  <button onClick={() => { setEditing(c._id); setForm({ name: c.name, description: c.description || '' }); }} className="text-primary-600 text-xs">Edit</button>
                  <button onClick={() => handleDelete(c._id)} className="text-red-600 text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminCategories;
