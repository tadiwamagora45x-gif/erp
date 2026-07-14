'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { formatDate } from '@/lib/utils';
import { FileText, Plus, Search, Download, Trash2, Upload, Paperclip } from 'lucide-react';

interface Document {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  entityType: string;
  entityId: string;
  description: string;
  uploadedBy: string;
  createdAt: string;
}

const entityTypes = [
  { value: '', label: 'All Types' },
  { value: 'product', label: 'Product' },
  { value: 'customer', label: 'Customer' },
  { value: 'supplier', label: 'Supplier' },
  { value: 'asset', label: 'Asset' },
  { value: 'sales-order', label: 'Sales Order' },
  { value: 'purchase-order', label: 'Purchase Order' },
  { value: 'rma', label: 'RMA' },
];

const attachEntities = [
  { value: 'product', label: 'Product' },
  { value: 'customer', label: 'Customer' },
  { value: 'supplier', label: 'Supplier' },
  { value: 'asset', label: 'Asset' },
  { value: 'sales-order', label: 'Sales Order' },
  { value: 'purchase-order', label: 'Purchase Order' },
  { value: 'rma', label: 'RMA' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const [data, setData] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachEntityType, setAttachEntityType] = useState('');
  const [attachEntityId, setAttachEntityId] = useState('');
  const [fileData, setFileData] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [fileDesc, setFileDesc] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (entityTypeFilter) params.set('entityType', entityTypeFilter);
      const res = await fetch(`/api/documents?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) { console.error('Failed to fetch documents', e); }
    finally { setLoading(false); }
  }, [search, entityTypeFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleFileSelect = (file: File) => {
    setFileName(file.name);
    setFileType(file.type || file.name.split('.').pop() || 'unknown');
    setFileSize(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setFileData(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!fileData || !fileName) { alert('Please select a file first'); return; }
    try {
      const payload: any = {
        fileName,
        fileType,
        fileSize,
        fileData,
        entityType: 'product',
        entityId: '',
        description: fileDesc,
      };
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Upload failed' })); alert(err.error); return; }
      setUploadOpen(false);
      setFileData(null);
      setFileName('');
      setFileDesc('');
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleAttach = async () => {
    if (!fileData || !fileName || !attachEntityType || !attachEntityId) {
      alert('Please select a file and provide entity type and ID');
      return;
    }
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          fileType,
          fileSize,
          fileData,
          entityType: attachEntityType,
          entityId: attachEntityId,
          description: fileDesc,
        }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Attach failed' })); alert(err.error); return; }
      setAttachOpen(false);
      setFileData(null);
      setFileName('');
      setFileDesc('');
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      if (!res.ok) throw new Error('Failed to download');
      const full = await res.json();
      const byteChars = atob(full.fileData);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
      const byteArr = new Uint8Array(byteNums);
      const blob = new Blob([byteArr], { type: doc.fileType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert('Failed to download file'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this document?')) return;
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    fetchData();
  };

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Document Management</h2>
          <p className="text-slate-500 mt-1">Upload, manage and attach documents</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setFileData(null); setFileName(''); setFileDesc(''); setAttachEntityType(''); setAttachEntityId(''); setAttachOpen(true); }}>
            <Paperclip className="h-4 w-4 mr-2" />Attach to...
          </Button>
          <Button onClick={() => { setFileData(null); setFileName(''); setFileDesc(''); setUploadOpen(true); }}>
            <Upload className="h-4 w-4 mr-2" />Upload Document
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><FileText className="h-5 w-5 text-mine-blue-800" />Documents</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" placeholder="Search documents..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
              </div>
              <Select options={entityTypes} value={entityTypeFilter} onChange={(e) => setEntityTypeFilter(e.target.value)} className="w-40" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead className="text-right">Size</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-400" />
                      <span className="truncate max-w-[200px]">{doc.fileName}</span>
                    </div>
                    {doc.description && <p className="text-xs text-slate-400 mt-0.5">{doc.description}</p>}
                  </TableCell>
                  <TableCell className="text-xs uppercase font-mono">{doc.fileType}</TableCell>
                  <TableCell className="text-xs">
                    <span className="capitalize">{doc.entityType}</span>
                    {doc.entityId && <span className="text-slate-400 ml-1">({doc.entityId})</span>}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{formatFileSize(doc.fileSize)}</TableCell>
                  <TableCell className="text-xs">{doc.uploadedBy}</TableCell>
                  <TableCell className="text-xs">{formatDate(doc.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => handleDownload(doc)} className="p-1.5 hover:bg-blue-50 rounded"><Download className="h-4 w-4 text-blue-500" /></button>
                      <button onClick={() => handleDelete(doc.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-500 py-8">No documents found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Document" size="lg">
        <div className="space-y-4">
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? 'border-mine-blue-500 bg-blue-50' : 'border-slate-300 hover:border-slate-400'}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-10 w-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm text-slate-600">Drag & drop a file here, or click to select</p>
            {fileName && (
              <div className="mt-3 inline-block bg-slate-100 rounded-lg px-3 py-2 text-sm">
                <span className="font-medium">{fileName}</span>
                <span className="text-slate-400 ml-2">{formatFileSize(fileSize)}</span>
              </div>
            )}
            <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
          </div>
          <Input label="Description" value={fileDesc} onChange={(e) => setFileDesc(e.target.value)} placeholder="Optional description" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={!fileData}>Upload</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={attachOpen} onClose={() => setAttachOpen(false)} title="Attach Document to Entity" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select label="Entity Type *" options={attachEntities} value={attachEntityType} onChange={(e) => setAttachEntityType(e.target.value)} placeholder="Select entity type..." />
            <Input label="Entity ID *" value={attachEntityId} onChange={(e) => setAttachEntityId(e.target.value)} placeholder="e.g. entity UUID" />
          </div>
          <div
            className="border-2 border-dashed rounded-lg p-6 text-center transition-colors border-slate-300 hover:border-slate-400 cursor-pointer"
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600">Drag & drop or click to select file</p>
            {fileName && (
              <div className="mt-2 inline-block bg-slate-100 rounded-lg px-3 py-2 text-sm">
                <span className="font-medium">{fileName}</span>
              </div>
            )}
            <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
          </div>
          <Input label="Description" value={fileDesc} onChange={(e) => setFileDesc(e.target.value)} placeholder="Optional description" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setAttachOpen(false)}>Cancel</Button>
          <Button onClick={handleAttach} disabled={!fileData || !attachEntityType || !attachEntityId}>Attach</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
