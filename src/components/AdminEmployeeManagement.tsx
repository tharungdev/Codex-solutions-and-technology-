import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  IdCard,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  adminCreateEmployee,
  adminDeleteEmployee,
  adminFetchAllEmployees,
  adminSetEmployeeStatus,
  adminUpdateEmployee,
  downloadEmployeeQrPng,
  EMPLOYEE_COMPANY_NAME,
  generateEmployeeQrDataUrl,
  getEmployeePhotoDataUrl,
  INITIAL_EMPLOYEE_SEED_SPEC,
  processEmployeePhotoFile,
  type EmployeePhotoPayload,
  type EmployeeRecord,
  type EmployeeStatus,
} from '../utils/employees';
import { downloadEmployeeIdCardPdf } from '../utils/employeePdfGenerator';
import { EmployeeIdCard } from './EmployeeIdCard';

interface AdminEmployeeManagementProps {
  onNotify: (message: string) => void;
}

interface EmployeeFormState {
  fullName: string;
  designation: string;
  age: string;
  companyName: string;
  employeeType: string;
  status: EmployeeStatus;
}

const DEFAULT_FORM: EmployeeFormState = {
  fullName: '',
  designation: '',
  age: '30',
  companyName: EMPLOYEE_COMPANY_NAME,
  employeeType: 'Staff',
  status: 'active',
};

export function AdminEmployeeManagement({
  onNotify,
}: AdminEmployeeManagementProps) {
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [photoMap, setPhotoMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EmployeeStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Add / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(
    null
  );
  const [form, setForm] = useState<EmployeeFormState>(DEFAULT_FORM);
  const [photoPayload, setPhotoPayload] = useState<EmployeePhotoPayload | null>(
    null
  );
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview ID Card modal state
  const [previewEmployee, setPreviewEmployee] = useState<EmployeeRecord | null>(
    null
  );
  const [previewQrUrl, setPreviewQrUrl] = useState('');

  // Confirm delete modal state (no window.confirm)
  const [deleteTarget, setDeleteTarget] = useState<EmployeeRecord | null>(null);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await adminFetchAllEmployees();
      setEmployees(list);
      const nextPhotos: Record<string, string> = {};
      await Promise.all(
        list.map(async (emp) => {
          if (emp.hasPhoto) {
            const src = await getEmployeePhotoDataUrl(emp);
            if (src) nextPhotos[emp.employeeId] = src;
          }
        })
      );
      setPhotoMap(nextPhotos);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Could not load employees from Firestore.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    let active = true;
    if (!previewEmployee) {
      setPreviewQrUrl('');
      return;
    }
    generateEmployeeQrDataUrl(previewEmployee.employeeId, 640)
      .then((url) => {
        if (active) setPreviewQrUrl(url);
      })
      .catch(() => {
        if (active) setPreviewQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [previewEmployee]);

  const hasJagennathanRecord = useMemo(
    () =>
      employees.some(
        (e) =>
          e.fullName.trim().toUpperCase() ===
          INITIAL_EMPLOYEE_SEED_SPEC.fullName.toUpperCase()
      ),
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (statusFilter !== 'all' && emp.status !== statusFilter) return false;
      if (!q) return true;
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.employeeId.toLowerCase().includes(q) ||
        emp.designation.toLowerCase().includes(q)
      );
    });
  }, [employees, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.status === 'active').length;
    return { total: employees.length, active, inactive: employees.length - active };
  }, [employees]);

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm(DEFAULT_FORM);
    setPhotoPayload(null);
    setPhotoPreviewUrl('');
    setRemoveExistingPhoto(false);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (emp: EmployeeRecord) => {
    setEditingEmployee(emp);
    setForm({
      fullName: emp.fullName,
      designation: emp.designation,
      age: String(emp.age),
      companyName: emp.companyName,
      employeeType: emp.employeeType,
      status: emp.status,
    });
    setPhotoPayload(null);
    setPhotoPreviewUrl(photoMap[emp.employeeId] || '');
    setRemoveExistingPhoto(false);
    setFormError('');
    setFormOpen(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const processed = await processEmployeePhotoFile(file);
      setPhotoPayload(processed);
      setPhotoPreviewUrl(processed.dataUrl);
      setRemoveExistingPhoto(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process image.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsedAge = Number(form.age);
    if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 100) {
      setFormError('Age must be a whole number between 18 and 100.');
      return;
    }

    setSaving(true);
    try {
      if (editingEmployee) {
        const { employee, photoSrc } = await adminUpdateEmployee(
          editingEmployee,
          {
            fullName: form.fullName,
            designation: form.designation,
            age: parsedAge,
            companyName: form.companyName,
            employeeType: form.employeeType,
            status: form.status,
            photo: photoPayload,
            removePhoto: removeExistingPhoto,
          }
        );
        setEmployees((prev) =>
          prev.map((item) =>
            item.employeeId === employee.employeeId ? employee : item
          )
        );
        setPhotoMap((prev) => {
          const next = { ...prev };
          if (photoSrc) next[employee.employeeId] = photoSrc;
          else if (removeExistingPhoto) delete next[employee.employeeId];
          return next;
        });
        if (previewEmployee?.employeeId === employee.employeeId) {
          setPreviewEmployee(employee);
        }
        onNotify(`Updated employee ${employee.fullName} (${employee.employeeId}).`);
      } else {
        const { employee, photoSrc } = await adminCreateEmployee({
          fullName: form.fullName,
          designation: form.designation,
          age: parsedAge,
          companyName: form.companyName,
          employeeType: form.employeeType,
          status: form.status,
          photo: photoPayload,
        });
        setEmployees((prev) => [employee, ...prev]);
        if (photoSrc) {
          setPhotoMap((prev) => ({ ...prev, [employee.employeeId]: photoSrc }));
        }
        onNotify(
          `Created employee ${employee.fullName} with unique ID ${employee.employeeId}.`
        );
        setPreviewEmployee(employee);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save employee record.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedJagennathan = async () => {
    setSeeding(true);
    setLoadError('');
    try {
      const { employee } = await adminCreateEmployee(INITIAL_EMPLOYEE_SEED_SPEC);
      setEmployees((prev) => [employee, ...prev]);
      onNotify(
        `Created ${employee.fullName} with unique random ID ${employee.employeeId}.`
      );
      setPreviewEmployee(employee);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to create S. JAGENNATHAN employee record.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleStatus = async (emp: EmployeeRecord) => {
    const nextStatus: EmployeeStatus =
      emp.status === 'active' ? 'inactive' : 'active';
    setBusyId(emp.employeeId);
    try {
      const updated = await adminSetEmployeeStatus(emp, nextStatus);
      setEmployees((prev) =>
        prev.map((item) =>
          item.employeeId === updated.employeeId ? updated : item
        )
      );
      if (previewEmployee?.employeeId === updated.employeeId) {
        setPreviewEmployee(updated);
      }
      onNotify(
        `${updated.fullName} (${updated.employeeId}) marked ${nextStatus.toUpperCase()}.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not update employee status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadPdf = async (emp: EmployeeRecord) => {
    setBusyId(`pdf_${emp.employeeId}`);
    try {
      await downloadEmployeeIdCardPdf(emp, {
        photoSrc: photoMap[emp.employeeId] || '',
      });
      onNotify(`Downloaded CR80 ID Card PDF for ${emp.employeeId}.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to generate ID card PDF.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadQr = async (emp: EmployeeRecord) => {
    setBusyId(`qr_${emp.employeeId}`);
    try {
      await downloadEmployeeQrPng(emp.employeeId, emp.fullName);
      onNotify(`Downloaded high-resolution QR code for ${emp.employeeId}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to export QR code.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(`del_${deleteTarget.employeeId}`);
    try {
      await adminDeleteEmployee(deleteTarget);
      setEmployees((prev) =>
        prev.filter((item) => item.employeeId !== deleteTarget.employeeId)
      );
      setPhotoMap((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.employeeId];
        return next;
      });
      if (previewEmployee?.employeeId === deleteTarget.employeeId) {
        setPreviewEmployee(null);
      }
      onNotify(
        `Deleted employee ${deleteTarget.fullName} (${deleteTarget.employeeId}).`
      );
      setDeleteTarget(null);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not delete employee record.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Header Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#0A0D12] text-white p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#E5C158]">
              Total Employees
            </div>
            <div className="font-display text-3xl font-extrabold mt-1">
              {stats.total}
            </div>
          </div>
          <IdCard className="w-8 h-8 text-[#D4AF37]" />
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700">
              Active Staff
            </div>
            <div className="font-display text-3xl font-extrabold text-emerald-900 mt-1">
              {stats.active}
            </div>
          </div>
          <ShieldCheck className="w-8 h-8 text-emerald-600" />
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-amber-700">
              Inactive Records
            </div>
            <div className="font-display text-3xl font-extrabold text-amber-900 mt-1">
              {stats.inactive}
            </div>
          </div>
          <ShieldOff className="w-8 h-8 text-amber-600" />
        </div>
      </div>

      {/* One-Click Initial Employee Setup Banner (only if S. JAGENNATHAN is not yet in DB) */}
      {!loading && !hasJagennathanRecord && (
        <div className="rounded-2xl border-2 border-[#D4AF37]/60 bg-gradient-to-r from-[#0A0D12] via-[#14171F] to-[#0A0D12] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-[#F5D77A] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pending Initial Employee Record</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Create Official ID for {INITIAL_EMPLOYEE_SEED_SPEC.fullName}
            </h3>
            <p className="text-xs text-zinc-300">
              {INITIAL_EMPLOYEE_SEED_SPEC.designation} · Age{' '}
              {INITIAL_EMPLOYEE_SEED_SPEC.age} ·{' '}
              {INITIAL_EMPLOYEE_SEED_SPEC.employeeType} · Status: Active ·
              Assigns a unique random 3-digit{' '}
              <code className="font-mono text-[#F5D77A]">CST-EMP-2026-XXX</code>{' '}
              ID verified against Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedJagennathan}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D77A] to-[#B38728] text-[#090B0F] text-sm font-bold shadow-md hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer shrink-0"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>Create S. JAGENNATHAN</span>
          </button>
        </div>
      )}

      {/* Toolbar: Search, Filter, Refresh, Add Employee */}
      <div className="bg-white border border-[#DCE7F2] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, employee ID, or designation..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | EmployeeStatus)
            }
            className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm bg-white text-[#0D1326] focus:outline-none focus:border-[#0F4C81]"
            aria-label="Filter employees by status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadEmployees()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE7F2] text-xs font-semibold text-[#475569] hover:bg-[#EAF4FC] cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A0D12] hover:bg-[#19202C] text-[#F5D77A] border border-[#D4AF37]/60 text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Employee Cards Grid */}
      {loading ? (
        <div className="bg-white border border-[#DCE7F2] rounded-2xl p-10 flex items-center justify-center gap-2.5 text-sm text-[#475569]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F4C81]" />
          <span>Loading employee registry...</span>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="bg-white border border-[#DCE7F2] rounded-2xl p-10 text-center space-y-2">
          <IdCard className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <div className="font-semibold text-[#0D1326]">
            {employees.length === 0
              ? 'No employee records created yet'
              : 'No employees match your search'}
          </div>
          <p className="text-xs text-[#64748B]">
            Add a new employee to automatically generate a unique random 3-digit
            ID, QR code, and print-ready ID card PDF.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredEmployees.map((emp) => {
            const isActive = emp.status === 'active';
            const photoSrc = photoMap[emp.employeeId] || '';
            const busyPdf = busyId === `pdf_${emp.employeeId}`;
            const busyQr = busyId === `qr_${emp.employeeId}`;
            const busyToggle = busyId === emp.employeeId;

            return (
              <div
                key={emp.employeeId}
                className="bg-white border border-[#DCE7F2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-[#D4AF37]/60 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-br from-[#F5D77A] via-[#D4AF37] to-[#8E6A1C] shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#0D1117] flex items-center justify-center">
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={emp.fullName}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <span className="font-display font-bold text-lg text-[#E5C158]">
                          {emp.fullName
                            .replace(/\./g, ' ')
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display font-extrabold text-base text-[#0D1326] truncate">
                        {emp.fullName}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isActive ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <ShieldOff className="w-3 h-3" />
                        )}
                        {emp.status}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#8E6A1C] uppercase tracking-wide mt-0.5 truncate">
                      {emp.designation}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                      <span className="font-mono font-bold text-[#0D1326] bg-[#F8FAFC] border border-[#DCE7F2] px-2 py-0.5 rounded">
                        {emp.employeeId}
                      </span>
                      <span>Age: {emp.age}</span>
                      <span>Type: {emp.employeeType}</span>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewEmployee(emp)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0D12] text-[#F5D77A] text-xs font-semibold hover:bg-[#19202C] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadPdf(emp)}
                    disabled={busyPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B38728] text-[#090B0F] text-xs font-bold hover:brightness-105 disabled:opacity-60 cursor-pointer"
                  >
                    {busyPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Download ID Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadQr(emp)}
                    disabled={busyQr}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-[#0D1326] text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    {busyQr ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <QrCode className="w-3.5 h-3.5" />
                    )}
                    <span>QR PNG</span>
                  </button>

                  <a
                    href={`/team/${encodeURIComponent(emp.employeeId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-[#0F4C81] text-xs font-semibold hover:bg-[#EAF4FC]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Verify Page</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => openEditModal(emp)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-[#475569] text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(emp)}
                    disabled={busyToggle}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isActive
                        ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                        : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    {busyToggle ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isActive ? (
                      <ShieldOff className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(emp)}
                    aria-label={`Delete ${emp.fullName}`}
                    className="ml-auto p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingEmployee ? 'Edit Employee' : 'Add New Employee'}
        >
          <div className="bg-white rounded-2xl border border-[#DCE7F2] shadow-2xl max-w-lg w-full overflow-hidden my-auto">
            <div className="bg-[#0A0D12] px-6 py-4 flex items-center justify-between border-b border-[#D4AF37]/40">
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  {editingEmployee ? 'Edit Employee Record' : 'Add New Employee'}
                </h2>
                <p className="text-[11px] font-mono text-[#E5C158] mt-0.5">
                  {editingEmployee
                    ? `Permanent ID: ${editingEmployee.employeeId}`
                    : 'Auto-generates unique random 3-digit CST-EMP-2026-XXX ID'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4">
              {/* Photo Upload Row */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full p-[2px] bg-gradient-to-br from-[#F5D77A] via-[#D4AF37] to-[#8E6A1C] shrink-0">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#0D1117] flex items-center justify-center">
                    {photoPreviewUrl && !removeExistingPhoto ? (
                      <img
                        src={photoPreviewUrl}
                        alt="Employee portrait preview"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <Upload className="w-6 h-6 text-[#D4AF37]" />
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#0D1326]">
                    Employee Photograph
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0D1326] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{photoPreviewUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                    {photoPreviewUrl && !removeExistingPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoPayload(null);
                          setPhotoPreviewUrl('');
                          setRemoveExistingPhoto(true);
                        }}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    JPG, PNG, or WebP (max 5 MB). Auto-cropped for CR80 ID cards.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    placeholder="e.g. S. JAGENNATHAN"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Designation *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.designation}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        designation: e.target.value,
                      }))
                    }
                    placeholder="e.g. BUSINESS DEVELOPMENT MANAGER"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    required
                    min={18}
                    max={100}
                    value={form.age}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, age: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Employee Type *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={form.employeeType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        employeeType: e.target.value,
                      }))
                    }
                    placeholder="Staff"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.companyName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        companyName: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F4C81]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0D1326] mb-1">
                    Employment Status *
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as EmployeeStatus,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#0F4C81]"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0D12] text-[#F5D77A] border border-[#D4AF37]/60 text-xs font-bold hover:bg-[#19202C] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {editingEmployee
                      ? 'Save Changes'
                      : 'Create Employee & Generate ID'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Digital ID Card Modal */}
      {previewEmployee && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Digital Employee ID Card Preview"
        >
          <div className="bg-[#0E1218] border border-[#D4AF37]/40 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 my-auto text-center">
            <div className="flex items-center justify-between text-left">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
                  Print-Ready CR80 Preview
                </div>
                <h3 className="font-display font-bold text-lg text-white">
                  {previewEmployee.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmployee(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex justify-center">
              <EmployeeIdCard
                employee={previewEmployee}
                photoSrc={photoMap[previewEmployee.employeeId] || ''}
                qrDataUrl={previewQrUrl}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void handleDownloadPdf(previewEmployee)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5D77A] to-[#B38728] text-[#090B0F] text-xs font-bold hover:brightness-105 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download / Regenerate PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadQr(previewEmployee)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#F5D77A] text-xs font-semibold hover:bg-white/5 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>Download QR</span>
              </button>
              <a
                href={`/team/${encodeURIComponent(previewEmployee.employeeId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-700 text-zinc-200 text-xs font-semibold hover:bg-white/5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Public Page</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Inline Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete employee"
        >
          <div className="bg-white rounded-2xl border border-[#DCE7F2] shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-[#0D1326]">
              Delete Employee Record?
            </h3>
            <p className="text-xs text-[#475569] leading-relaxed">
              This will permanently remove{' '}
              <strong>{deleteTarget.fullName}</strong> (
              <span className="font-mono font-bold">
                {deleteTarget.employeeId}
              </span>
              ) and invalidate its QR verification link. You can deactivate the
              record instead if you want to preserve its history.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={busyId === `del_${deleteTarget.employeeId}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                {busyId === `del_${deleteTarget.employeeId}` && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
