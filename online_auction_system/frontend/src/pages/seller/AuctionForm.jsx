import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { auctionAPI, categoryAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { PageLoader } from '../../components/ui/Spinner';

const AuctionForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [form, setForm] = useState({
    title: '', description: '', category: '', startingPrice: '',
    reservePrice: '', bidIncrement: '1', startTime: '', endTime: '',
    condition: 'good', status: 'scheduled', publish: 'true',
    location: { city: '', state: '', country: '' },
  });

  useEffect(() => {
    categoryAPI.getAll().then(({ data }) => setCategories(data.data));
    if (isEdit) {
      auctionAPI.getById(id).then(({ data }) => {
        const a = data.auction;
        setForm({
          title: a.title,
          description: a.description,
          category: a.category?._id || a.category,
          startingPrice: a.startingPrice.toString(),
          reservePrice: a.reservePrice?.toString() || '',
          bidIncrement: a.bidIncrement?.toString() || '1',
          startTime: new Date(a.startTime).toISOString().slice(0, 16),
          endTime: new Date(a.endTime).toISOString().slice(0, 16),
          condition: a.condition,
          status: a.status,
          publish: 'true',
          location: a.location || { city: '', state: '', country: '' },
        });
        setExistingImages(a.images || []);
      }).finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const formData = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (key === 'location') {
        formData.append('location', JSON.stringify(val));
      } else {
        formData.append(key, val);
      }
    });
    images.forEach((file) => formData.append('images', file));

    try {
      if (isEdit) {
        await auctionAPI.update(id, formData);
        toast.success('Auction updated!');
      } else {
        await auctionAPI.create(formData);
        toast.success('Auction created!');
      }
      navigate('/seller/auctions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save auction');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-2xl">
      <h2 className="text-xl font-bold mb-6">{isEdit ? 'Edit Auction' : 'Create New Auction'}</h2>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="label">Title *</label>
          <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" required />
        </div>
        <div>
          <label className="label">Description *</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={5} required />
        </div>
        <div>
          <label className="label">Category *</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" required>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Starting Price ($) *</label>
            <input type="number" step="0.01" min="0" value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">Reserve Price ($)</label>
            <input type="number" step="0.01" min="0" value={form.reservePrice} onChange={(e) => setForm({ ...form, reservePrice: e.target.value })} className="input" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Bid Increment ($)</label>
            <input type="number" step="0.01" min="1" value={form.bidIncrement} onChange={(e) => setForm({ ...form, bidIncrement: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Condition</label>
            <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="input">
              {['new', 'like-new', 'good', 'fair', 'poor'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Start Time *</label>
            <input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">End Time *</label>
            <input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="input" required />
          </div>
        </div>
        <div>
          <label className="label">Images (max 10, 5MB each)</label>
          {existingImages.length > 0 && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {existingImages.map((img) => (
                <img key={img.publicId} src={img.url} alt="" className="w-16 h-16 object-cover rounded" />
              ))}
            </div>
          )}
          <input type="file" accept="image/*" multiple onChange={(e) => setImages(Array.from(e.target.files))} className="input" />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting ? 'Saving...' : isEdit ? 'Update Auction' : 'Create Auction'}
        </button>
      </form>
    </div>
  );
};

export default AuctionForm;
