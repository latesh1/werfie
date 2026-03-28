import React, { useState, useEffect } from 'react';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, CheckCircle, RefreshCw, Zap, Trash2, Globe, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function WorldLeadersAdminPage() {
  const [leaders, setLeaders] = useState([]);
  const [institutions, setInstitutions] = useState([]); // Array of approved institutions
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const { user } = useAuth();
  
  // Form State
  const [formData, setFormData] = useState({
    institutionId: '',
    leaderName: '',
    title: '',
    country: '',
    region: '',
    priorityRank: 5,
    autoPushEnabled: false,
    verifiedStatus: true,
    profileImage: ''
  });

  useEffect(() => {
    fetchLeaders();
    fetchInstitutions();
  }, []);

  const fetchInstitutions = async () => {
    try {
      const res = await api.get('/admin/institutional?status=approved');
      const payload = res.data?.data || res.data || res;
      if (Array.isArray(payload)) setInstitutions(payload);
    } catch (error) {
      console.error('Failed to fetch institutions:', error);
    }
  };

  const fetchLeaders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/leaders');
      
      const payload = res.data?.data || res.data || res;
      if (Array.isArray(payload)) {
        setLeaders(payload);
      } else if (payload && Array.isArray(payload.leaders)) {
        setLeaders(payload.leaders);
      }
    } catch (error) {
      console.error('Failed to fetch leaders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaders();
  }, []);

  useRefreshOnFocus(fetchLeaders);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'institutionId') {
      const selectedInst = institutions.find(inst => inst.id === value);
      if (selectedInst) {
        setFormData(prev => ({
          ...prev,
          institutionId: value,
          leaderName: selectedInst.repFullName || selectedInst.user_name || '',
          title: selectedInst.repJobTitle || 'Representative',
          country: selectedInst.country || '',
          profileImage: selectedInst.logoUrl || selectedInst.repIdUrl || ''
        }));
        return;
      }
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAddLeader = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leaders', {
        ...formData,
        priorityRank: parseInt(formData.priorityRank, 10)
      });
      setShowAddForm(false);
      fetchLeaders(); // Refresh list
      // Reset form
      setFormData({
        institutionId: '', leaderName: '', title: '', country: '', region: '',
        priorityRank: 5, autoPushEnabled: false, verifiedStatus: true, profileImage: ''
      });
    } catch (error) {
      console.error('Failed to add leader:', error);
      alert('Failed to add leader: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleRecalculatePriority = async () => {
    try {
      setLoading(true);
      const res = await api.post('/admin/leaders/recalculate');
      await fetchLeaders();
      alert(`Dynamic Priority Engine Complete: Re-orbited ${res.data?.processed || 'all'} leaders globally.`);
    } catch (e) {
      alert('Failed to trigger algorithmic recalibration.');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkVerify = async () => {
    const region = window.prompt("Target Geopolitical Zone (e.g., Europe, Global):");
    if (!region) return;
    try {
      setLoading(true);
      const res = await api.post('/admin/leaders/bulk-verify', { region, adminId: user?.id || 'UI_ADMIN' });
      await fetchLeaders();
      alert(res.data?.message || `Successfully verified ${res.data?.verifiedCount} leaders in ${region}.`);
    } catch (e) {
      alert('Failed to blast verification pulse into the region.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to completely erase this World Leader?')) {
      try {
        await api.delete(`/leaders/${id}`);
        fetchLeaders();
      } catch (error) {
        console.error('Failed to detatch leader:', error);
        alert('Failed to delete leader.');
      }
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-2 mb-8 relative z-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-md">World Leaders Hub</h1>
        <p className="text-white/60">Manage verified Heads of State, govern orbital priority, and issue global diplomatic directives.</p>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-72">
            <Input 
              type="text" 
              placeholder="Query geopolitical entities..." 
              className="pl-10 bg-black/40 border-white/10 text-white placeholder:text-white/40 focus:border-indigo-500/50 backdrop-blur-md rounded-xl h-11"
            />
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-white/40" />
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outline" className="bg-black/40 border-white/10 text-white flex-1 md:flex-auto hover:bg-white/10 hover:text-white backdrop-blur-md rounded-xl h-11 transition-all" onClick={handleBulkVerify}>
            <Globe className="w-4 h-4 mr-2 text-cyan-400" /> Zone Pulse
          </Button>
          <Button variant="outline" className="bg-black/40 border-white/10 text-white flex-1 md:flex-auto hover:bg-white/10 hover:text-white backdrop-blur-md rounded-xl h-11 transition-all" onClick={handleRecalculatePriority}>
            <RefreshCw className="w-4 h-4 mr-2 text-indigo-400" /> Sync Orbits
          </Button>
          <Button className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex-1 md:flex-auto shadow-indigo-500/20 rounded-xl h-11 transition-all" onClick={() => setShowAddForm(!showAddForm)}>
            {showAddForm ? 'Cancel Operation' : <><Plus className="w-4 h-4 mr-2" /> Provision Protocol</>}
          </Button>
        </div>
      </div>

      {showAddForm && (
        <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl relative z-10">
          <CardHeader>
            <CardTitle className="text-white">Provision New Temporal Leader</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddLeader} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Institution / Organization</label>
                  <select name="institutionId" value={formData.institutionId} onChange={handleInputChange} className="w-full flex h-10 rounded-xl border border-white/10 bg-black/50 text-white px-3 py-2 text-sm focus:border-indigo-500 transition-colors" required>
                    <option value="" className="bg-black text-white/60">Select an Authorized Institution...</option>
                    {institutions.map(inst => (
                      <option key={inst.id} value={inst.id} className="bg-black">{inst.institutionName} ({inst.country || 'Global'})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Leader Name</label>
                  <Input name="leaderName" value={formData.leaderName} onChange={handleInputChange} required placeholder="e.g. John Doe" className="bg-black/50 border-white/10 rounded-xl text-white" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Official Title</label>
                  <Input name="title" value={formData.title} onChange={handleInputChange} required placeholder="e.g. President" className="bg-black/50 border-white/10 rounded-xl text-white" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Country</label>
                  <Input name="country" value={formData.country} onChange={handleInputChange} required placeholder="e.g. United States" className="bg-black/50 border-white/10 rounded-xl text-white" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Geopolitical Region</label>
                  <select name="region" value={formData.region} onChange={handleInputChange} className="w-full flex h-10 rounded-xl border border-white/10 bg-black/50 text-white px-3 py-2 text-sm focus:border-indigo-500 transition-colors" required>
                    <option value="" className="bg-black">Select Region Zone</option>
                    <option value="North America" className="bg-black">North America</option>
                    <option value="Europe" className="bg-black">Europe</option>
                    <option value="Asia" className="bg-black">Asia</option>
                    <option value="Middle East" className="bg-black">Middle East</option>
                    <option value="Africa" className="bg-black">Africa</option>
                    <option value="South America" className="bg-black">South America</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/80">Injected Priority Rank (1-10)</label>
                  <Input name="priorityRank" type="number" min="1" max="1000" value={formData.priorityRank} onChange={handleInputChange} required className="bg-black/50 border-white/10 rounded-xl text-white" />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-medium text-white/80">Profile Image Repository URL</label>
                  <Input name="profileImage" value={formData.profileImage} onChange={handleInputChange} placeholder="https://..." className="bg-black/50 border-white/10 rounded-xl text-white" />
                </div>
              </div>

              <div className="flex gap-6 mt-4 p-4 bg-white/5 border border-white/5 rounded-xl">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className={`w-5 h-5 rounded flex items-center justify-center border transition-all ${formData.autoPushEnabled ? 'bg-indigo-500 border-indigo-500' : 'bg-black/40 border-white/20 group-hover:border-white/40'}`}>
                    <input type="checkbox" name="autoPushEnabled" checked={formData.autoPushEnabled} onChange={handleInputChange} className="hidden" />
                    {formData.autoPushEnabled && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                  </div>
                  <span className="text-sm text-white/80 font-medium">Enable Global Auto-Push Resonance</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className={`w-5 h-5 rounded flex items-center justify-center border transition-all ${formData.verifiedStatus ? 'bg-emerald-500 border-emerald-500' : 'bg-black/40 border-white/20 group-hover:border-white/40'}`}>
                    <input type="checkbox" name="verifiedStatus" checked={formData.verifiedStatus} onChange={handleInputChange} className="hidden" />
                    {formData.verifiedStatus && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                  </div>
                  <span className="text-sm text-white/80 font-medium">Auto-Verify Authority</span>
                </label>
              </div>

              <Button type="submit" className="w-full mt-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl h-11">Inject Protocol</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ── Anti-Gravity Grid ── */}
      <div className="relative z-0">
          {loading ? (
            <div className="flex justify-center items-center py-24 text-white/40">
               <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
          ) : leaders.length === 0 ? (
            <div className="text-center py-24 text-white/40">No Authorities currently detected in matrix.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-2">
              {leaders.map((leader) => (
                <div key={leader.id} className="relative group p-6 rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl transition-all duration-700 hover:bg-black/60 hover:-translate-y-4 hover:shadow-[0_0_40px_rgba(79,70,229,0.25)] hover:border-white/30 overflow-hidden transform perspective-1000">
                  
                  {/* Glow overlay */}
                  <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center overflow-hidden border border-white/10 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        {leader.profileImage ? (
                          <img src={leader.profileImage} alt={leader.leaderName} className="object-cover w-full h-full" />
                        ) : (
                          <span className="font-bold text-2xl text-indigo-300">{leader.leaderName.charAt(0)}</span>
                        )}
                      </div>
                      
                      <div className="flex flex-col items-end gap-2">
                        <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-black tracking-widest uppercase shadow-[0_0_10px_rgba(99,102,241,0.2)]">
                          Rank {leader.priorityRank}
                        </div>
                        {leader.verifiedStatus && (
                          <div className="inline-flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold tracking-wider">
                            <Shield className="w-3.5 h-3.5" /> VERIFIED
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mb-4 flex-grow">
                      <h3 className="text-xl font-bold text-white drop-shadow-sm mb-1 line-clamp-1">{leader.leaderName}</h3>
                      <p className="text-sm text-indigo-300/80 font-medium line-clamp-1">{leader.title}</p>
                    </div>

                    <div className="flex items-center gap-2 mb-6 text-white/50 text-xs font-medium">
                      <Globe className="w-3.5 h-3.5 text-white/40" />
                      <span>{leader.country} <span className="text-white/20 mx-1.5">•</span> {leader.region}</span>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-white/10 group-hover:border-white/20 transition-colors">
                      <div className="flex gap-2">
                        {leader.autoPushEnabled && <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] px-2 py-0.5 rounded-full font-bold">PULSE ENABLED</span>}
                      </div>
                      
                      <Button variant="ghost" size="sm" className="h-8 text-white/30 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors rounded-xl" onClick={() => handleDelete(leader.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
