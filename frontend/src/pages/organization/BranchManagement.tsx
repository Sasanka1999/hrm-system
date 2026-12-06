import { useEffect, useMemo, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import DataTable, { type Column } from '../../components/DataTable';
import {
  Plus, GitBranch, Pencil, Trash2, MapPin, X, Save,
  Building2, Phone, Mail, Filter
} from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Leaflet Marker Icon Fix
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface Company {
  id: number;
  name: string;
  code: string;
}

interface Branch {
  id: number;
  companyId: number;
  companyName: string;
  code: string;
  name: string;
  addressLine1?: string;
  city: string;
  phone: string;
  email: string;
  latitude?: number;
  longitude?: number;
  geofenceRadius?: number;
}

const labelClass =
  "block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5";

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

function LocationMarker({
  position,
  setPosition,
  setLatInput,
  setLngInput
}: {
  position: L.LatLng | null;
  setPosition: (pos: L.LatLng) => void;
  setLatInput: (val: string) => void;
  setLngInput: (val: string) => void;
}) {
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      setLatInput(e.latlng.lat.toFixed(6));
      setLngInput(e.latlng.lng.toFixed(6));
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position === null ? null : <Marker position={position} />;
}

export default function BranchManagement() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const confirm = useConfirm();

  // Company filter state
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('all');

  // Form State
  const [companyId, setCompanyId] = useState<string>('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Geo-fence State
  const [mapPosition, setMapPosition] = useState<L.LatLng | null>(null);
  const [geofenceRadius, setGeofenceRadius] = useState<number>(100);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');

  const fetchData = async () => {
    try {
      const [branchRes, companyRes] = await Promise.all([
        axiosClient.get('/organization/branches'),
        axiosClient.get('/organization/companies')
      ]);

      setBranches(branchRes.data.filter((b: any) => !b.deleted));
      setCompanies(companyRes.data.filter((c: any) => !c.deleted));
    } catch (err) {
      console.error('Error fetching data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Company-wise filtering
  const filteredBranches = useMemo(() => {
    if (selectedCompanyFilter === 'all') {
      return branches;
    }

    return branches.filter(
      branch => String(branch.companyId) === selectedCompanyFilter
    );
  }, [branches, selectedCompanyFilter]);

  const handleLatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLatInput(val);

    const lat = parseFloat(val);
    const lng = parseFloat(lngInput);

    if (!isNaN(lat) && !isNaN(lng)) {
      setMapPosition(L.latLng(lat, lng));
    }
  };

  const handleLngChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLngInput(val);

    const lat = parseFloat(latInput);
    const lng = parseFloat(val);

    if (!isNaN(lat) && !isNaN(lng)) {
      setMapPosition(L.latLng(lat, lng));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!companyId) {
      return alert("Please select a company");
    }

    try {
      const lat = parseFloat(latInput);
      const lng = parseFloat(lngInput);

      const payload = {
        companyId: Number(companyId),
        code,
        name,
        addressLine1,
        city,
        phone,
        email,
        latitude: (!isNaN(lat) && latInput !== '') ? lat : null,
        longitude: (!isNaN(lng) && lngInput !== '') ? lng : null,
        geofenceRadius: Number(geofenceRadius)
      };

      if (editingId) {
        await axiosClient.put(`/organization/branches/${editingId}`, payload);
      } else {
        await axiosClient.post('/organization/branches', payload);
      }

      setIsModalOpen(false);
      resetForm();
      await fetchData();
    } catch (err) {
      alert('Error saving branch');
    }
  };

  const handleEdit = (branch: Branch) => {
    setEditingId(branch.id);
    setCompanyId(String(branch.companyId));
    setCode(branch.code);
    setName(branch.name);
    setAddressLine1(branch.addressLine1 || '');
    setCity(branch.city || '');
    setPhone(branch.phone || '');
    setEmail(branch.email || '');

    if (branch.latitude && branch.longitude) {
      setMapPosition(L.latLng(branch.latitude, branch.longitude));
      setLatInput(branch.latitude.toString());
      setLngInput(branch.longitude.toString());
    } else {
      setMapPosition(null);
      setLatInput('');
      setLngInput('');
    }

    setGeofenceRadius(branch.geofenceRadius || 100);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Delete Branch',
      message: 'Are you sure you want to delete this branch?',
      confirmText: 'Yes, Delete',
      type: 'danger'
    });

    if (isConfirmed) {
      try {
        await axiosClient.delete(`/organization/branches/${id}`);
        await fetchData();
      } catch (err) {
        alert('Error deleting branch.');
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setCompanyId('');
    setCode('');
    setName('');
    setAddressLine1('');
    setCity('');
    setPhone('');
    setEmail('');
    setMapPosition(null);
    setLatInput('');
    setLngInput('');
    setGeofenceRadius(100);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const columns: Column<Branch>[] = [
    {
      header: 'Code',
      accessor: 'code',
      render: (row) => (
        <span className="font-semibold text-slate-700">{row.code}</span>
      )
    },
    {
      header: 'Branch Name',
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-md">
            <GitBranch className="h-4 w-4" />
          </div>
          <span className="font-medium text-gray-900">{row.name}</span>
        </div>
      )
    },
    {
      header: 'Company',
      accessor: 'companyName',
      render: (row) => (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Building2 className="h-4 w-4 text-slate-400" />
          {row.companyName}
        </div>
      )
    },
    {
      header: 'Geo-fence',
      accessor: 'latitude',
      render: (row) => (
        row.latitude && row.longitude ? (
          <div className="flex items-center gap-1 text-sm text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md w-max font-medium border border-blue-100">
            <MapPin className="h-3.5 w-3.5" />
            Set ({row.geofenceRadius}m)
          </div>
        ) : (
          <span className="text-gray-400 text-sm italic">Not Set</span>
        )
      )
    },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleEdit(row)}
            className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors"
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            onClick={() => handleDelete(row.id)}
            className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <GitBranch className="h-6 w-6" />
            </div>
            Branches
          </h1>

          <p className="text-gray-500 text-sm mt-2 ml-11">
            Manage company branches and locations.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition shadow-sm text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Add Branch
        </button>
      </div>

      {/* Company Filter and Branch Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <Filter className="h-4 w-4" />
              Company Filter
            </div>

            <select
              value={selectedCompanyFilter}
              onChange={e => setSelectedCompanyFilter(e.target.value)}
              className={`${inputClass} sm:max-w-xs`}
            >
              <option value="all">All Companies</option>
              {companies.map(company => (
                <option key={company.id} value={String(company.id)}>
                  {company.name} ({company.code})
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-500">
              Showing {filteredBranches.length} of {branches.length} branches
            </span>
          </div>
        </div>

        <div className="p-4">
          <DataTable
            data={filteredBranches}
            columns={columns}
            searchPlaceholder="Search branches by name or city..."
          />
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl animate-in zoom-in-95 duration-200 my-4 sm:my-6 max-h-[calc(100vh-2rem)] overflow-y-auto">

            <div className="flex justify-between items-center p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">
                {editingId ? 'Edit Branch Details' : 'Add New Branch'}
              </h2>

              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:bg-slate-100 p-2 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className={labelClass}>Company *</label>
                  <select
                    required
                    value={companyId}
                    onChange={e => setCompanyId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">-- Select Company --</option>
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Branch Code *</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    className={inputClass}
                    placeholder="e.g. CMB-HQ"
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className={labelClass}>Branch Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Colombo Head Office"
                />
              </div>

              <div className="mb-6">
                <label className={labelClass}>Address</label>
                <input
                  type="text"
                  value={addressLine1}
                  onChange={e => setAddressLine1(e.target.value)}
                  className={inputClass}
                  placeholder="123, Galle Road"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div>
                  <label className={labelClass}>City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className={inputClass}
                    placeholder="Colombo 03"
                  />
                </div>

                <div>
                  <label className={labelClass}>Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className={`${inputClass} pl-10`}
                      placeholder="011 234 5678"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className={`${inputClass} pl-10`}
                      placeholder="branch@company.com"
                    />
                  </div>
                </div>
              </div>

              {/* Geo-fence Setup */}
              <div className="border-t border-slate-200 pt-6 mb-6">
                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  Geo-fence Configuration
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-500 mb-2">
                      Click on the map to set the location, or enter coordinates manually.
                    </label>

                    <div className="h-72 w-full rounded-xl overflow-hidden border border-slate-300 shadow-inner relative z-0">
                      <MapContainer
                        center={mapPosition || [6.9271, 79.8612]}
                        zoom={13}
                        style={{ height: '100%', width: '100%' }}
                      >
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                        <LocationMarker
                          position={mapPosition}
                          setPosition={setMapPosition}
                          setLatInput={setLatInput}
                          setLngInput={setLngInput}
                        />

                        {mapPosition && (
                          <Circle
                            center={mapPosition}
                            radius={Number(geofenceRadius)}
                            pathOptions={{
                              color: '#2563eb',
                              fillColor: '#3b82f6',
                              fillOpacity: 0.2
                            }}
                          />
                        )}
                      </MapContainer>
                    </div>
                  </div>

                  <div className="flex flex-col gap-5">
                    <div>
                      <label className={labelClass}>Radius (Meters)</label>
                      <input
                        type="number"
                        value={geofenceRadius}
                        onChange={e => setGeofenceRadius(Number(e.target.value))}
                        className={inputClass}
                        placeholder="100"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Latitude</label>
                      <input
                        type="number"
                        step="any"
                        value={latInput}
                        onChange={handleLatChange}
                        className={inputClass}
                        placeholder="e.g. 6.9271"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Longitude</label>
                      <input
                        type="number"
                        step="any"
                        value={lngInput}
                        onChange={handleLngChange}
                        className={inputClass}
                        placeholder="e.g. 79.8612"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 shadow-sm transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {editingId ? 'Update Branch' : 'Save Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}