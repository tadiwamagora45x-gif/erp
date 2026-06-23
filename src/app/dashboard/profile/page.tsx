'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader } from '@/components/ui/loader';
import { User, Mail, Phone, Building, Shield, Camera, Key, Save, CheckCircle, AlertCircle, Upload } from 'lucide-react';

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', department: '', avatar: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [showAvatarInput, setShowAvatarInput] = useState(false);

  useEffect(() => {
    fetch('/api/auth/profile')
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setForm({
            name: data.name || '',
            phone: data.phone || '',
            department: data.department || '',
            avatar: data.avatar || '',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    update();
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 3000);
  };

  const handlePasswordChange = async () => {
    setPwError('');
    setPwSuccess('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwError('Passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPwError('Password must be at least 6 characters');
      return;
    }
    setPwSaving(true);
    const res = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(passwordForm),
    });
    const data = await res.json();
    if (data.error) {
      setPwError(data.error);
    } else {
      setPwSuccess('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    }
    setPwSaving(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm({ ...form, avatar: ev.target?.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setForm({ ...form, avatar: '' });
  };

  const user = session?.user as any;
  const initials = (form.name || user?.email || 'U').split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Profile</h2>
        <p className="text-slate-500 mt-1">Manage your personal information and security settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Avatar & Quick Info */}
        <Card className="lg:col-span-1">
          <CardContent className="pt-6 text-center">
            <div className="relative inline-block">
              {form.avatar ? (
                <img src={form.avatar} alt="Avatar" className="h-24 w-24 rounded-full object-cover border-4 border-slate-100 mx-auto" />
              ) : (
                <div className="h-24 w-24 rounded-full bg-mine-blue-100 border-4 border-slate-100 flex items-center justify-center mx-auto">
                  <span className="text-3xl font-bold text-mine-blue-700">{initials}</span>
                </div>
              )}
              <button
                onClick={() => setShowAvatarInput(!showAvatarInput)}
                className="absolute bottom-0 right-0 p-1.5 bg-white rounded-full border border-slate-200 shadow-sm hover:bg-slate-50"
              >
                <Camera className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-4">{form.name || user?.email}</h3>
            <Badge variant={user?.role === 'admin' ? 'destructive' : 'success'} className="mt-1">
              {user?.role || 'User'}
            </Badge>
            <p className="text-sm text-slate-500 mt-2">{user?.email}</p>

            {showAvatarInput && (
              <div className="mt-4 space-y-3">
                <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-slate-200 rounded-xl hover:border-mine-blue-400 transition-colors cursor-pointer">
                  <Upload className="h-5 w-5 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">Choose image from device</span>
                  <span className="text-[10px] text-slate-400">JPG, PNG or GIF. Max 5MB</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-2 text-slate-400">or paste URL</span>
                  </div>
                </div>
                <Input
                  value={form.avatar}
                  onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                  placeholder="https://example.com/photo.jpg"
                />
                {form.avatar && (
                  <button onClick={handleRemoveAvatar} className="text-xs text-red-500 hover:text-red-700 font-medium">
                    Remove photo
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Profile Form */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-mine-blue-800" />
              Personal Information
            </CardTitle>
            <CardDescription>Update your profile details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" />
              <Input label="Email" value={user?.email || ''} disabled />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Phone className="absolute left-3 top-[38px] h-4 w-4 text-slate-400" />
                <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+263..." className="pl-9" />
              </div>
              <div className="relative">
                <Building className="absolute left-3 top-[38px] h-4 w-4 text-slate-400" />
                <Input label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Finance" className="pl-9" />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button onClick={handleSave} loading={saving}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
              {saved && (
                <span className="text-sm text-green-600 flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" /> Saved
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Key className="h-5 w-5 text-mine-amber-700" />
              Change Password
            </CardTitle>
            <CardDescription>Update your login credentials</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pwError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4" /> {pwError}
              </div>
            )}
            {pwSuccess && (
              <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm flex items-center gap-2">
                <CheckCircle className="h-4 w-4" /> {pwSuccess}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Current Password" type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
              <Input label="New Password" type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
              <Input label="Confirm Password" type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
            </div>
            <Button onClick={handlePasswordChange} loading={pwSaving} variant="secondary">
              <Key className="h-4 w-4 mr-2" />
              Update Password
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
