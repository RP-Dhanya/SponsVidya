import { useMemo, useState } from 'react';
import { Check, Eye, ExternalLink, FileText, Search, ShieldCheck, X } from 'lucide-react';
import { Alert, Avatar, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Tabs, Textarea } from '../../components/ui';
import { VerificationBadge } from '../../components/verification';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useDocumentSync } from '../../context/DocumentSyncContext';
import { api } from '../../lib/api';
import { LAYERS, LAYER_META } from '../../lib/constants';
import { LAYER_FOR_TYPE } from '../../lib/documents';
import { formatBytes, formatDate, fullName } from '../../lib/utils';

// The review queue comes straight from the server, so it includes every upload.
export default function AdminVerifications() {
  const { adminToken } = useAuth();
  const { data } = useData();
  const { adminDocuments, refresh, status } = useDocumentSync();
  const [tab, setTab] = useState('pending');
  const [layerFilter, setLayerFilter] = useState('');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [viewing, setViewing] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const items = useMemo(
    () =>
      adminDocuments.map((d) => ({
        ...d,
        layer: LAYER_FOR_TYPE[d.type],
        student: data.students.find((s) => s.regNo === d.regNo) ?? null,
      })),
    [adminDocuments, data.students],
  );

  const shown = items.filter((i) => {
    if (tab !== 'all' && i.status !== tab) return false;
    if (layerFilter && i.layer !== layerFilter) return false;
    if (q) {
      const hay = `${i.student ? fullName(i.student) : ''} ${i.regNo}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  async function review(item, newStatus, note) {
    setBusyId(item.id);
    setActionError('');
    try {
      await api.reviewDocument(adminToken, item.id, newStatus, note);
      await refresh();
      setViewing(null);
    } catch (err) {
      setActionError(err.message);
      throw err;
    } finally {
      setBusyId(null);
    }
  }

  async function openFile(item) {
    setActionError('');
    try {
      await api.openDocument(adminToken, item.id);
    } catch (err) {
      setActionError(err.message);
    }
  }

  const count = (s) => items.filter((i) => i.status === s).length;

  return (
    <div>
      <PageHeader
        title="Verifications"
        subtitle="Review each student’s Aadhaar card, college registration form and income certificate. A student is marked Verified once all three are approved."
      />

      {actionError && (
        <Alert tone="error" className="mb-5">
          {actionError}
        </Alert>
      )}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'pending', label: 'Pending', count: count('pending') },
            { value: 'verified', label: 'Verified', count: count('verified') },
            { value: 'rejected', label: 'Rejected', count: count('rejected') },
            { value: 'all', label: 'All', count: items.length },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <Input aria-label="Search students" placeholder="Name or register no." className="pl-9 sm:w-60" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select aria-label="Document" value={layerFilter} onChange={(e) => setLayerFilter(e.target.value)} className="sm:w-52">
            <option value="">All documents</option>
            {LAYERS.map((l) => (
              <option key={l} value={l}>
                {LAYER_META[l].long}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={status === 'loading' ? 'Loading documents…' : tab === 'pending' ? 'No pending verifications' : 'Nothing here'}
            description={status === 'offline' ? 'The document server could not be reached.' : 'Try a different tab or filter.'}
          />
        ) : (
          <ul className="divide-y divide-stone-200 dark:divide-stone-800">
            {shown.map((item) => {
              const Icon = LAYER_META[item.layer].icon;
              const name = item.student ? fullName(item.student) : item.regNo;
              return (
                <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{name}</p>
                      <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                        {item.student ? `${item.regNo} · ${item.student.department}, Year ${item.student.year}` : 'Student profile not found'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm sm:w-56">
                    <Icon className="h-4 w-4 shrink-0 text-stone-500" />
                    <div className="min-w-0">
                      <p className="truncate">{LAYER_META[item.layer].title}</p>
                      <p className="truncate text-xs text-stone-500">{item.originalName}</p>
                    </div>
                  </div>
                  <div className="text-xs text-stone-500 sm:w-28">{formatDate(item.uploadedAt)}</div>
                  <div className="sm:w-28">
                    <VerificationBadge status={item.status} />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setViewing(item)} aria-label="View details">
                      <Eye className="h-4 w-4" />
                    </Button>
                    {item.status === 'pending' && (
                      <>
                        <Button size="sm" variant="success" loading={busyId === item.id} onClick={() => review(item, 'verified').catch(() => {})}>
                          <Check className="h-4 w-4" /> Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setRejecting(item)} disabled={busyId === item.id}>
                          <X className="h-4 w-4" /> Reject
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <DetailModal
        item={viewing}
        busy={busyId === viewing?.id}
        onClose={() => setViewing(null)}
        onOpenFile={openFile}
        onApprove={(i) => review(i, 'verified').catch(() => {})}
        onReject={(i) => {
          setViewing(null);
          setRejecting(i);
        }}
      />
      <RejectModal
        item={rejecting}
        onClose={() => setRejecting(null)}
        onConfirm={async (note) => {
          await review(rejecting, 'rejected', note);
          setRejecting(null);
        }}
      />
    </div>
  );
}

function DetailModal({ item, onClose, onApprove, onReject, onOpenFile, busy }) {
  if (!item) return null;
  const s = item.student;
  const rows = [
    ['Student', s ? fullName(s) : '—'],
    ['Register number', item.regNo],
    ['Department', s ? `${s.department}, Year ${s.year}` : '—'],
    ['Document', LAYER_META[item.layer].long],
    ['Submitted', formatDate(item.uploadedAt)],
    ...(item.reviewedAt ? [['Reviewed', formatDate(item.reviewedAt)]] : []),
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title="Verification details"
      footer={
        item.status === 'pending' ? (
          <>
            <Button variant="danger" onClick={() => onReject(item)} disabled={busy}>
              Reject
            </Button>
            <Button variant="success" onClick={() => onApprove(item)} loading={busy}>
              Approve
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="space-y-4">
        <VerificationBadge status={item.status} />
        <dl className="divide-y divide-stone-200 text-sm dark:divide-stone-800">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2">
              <dt className="text-stone-500 dark:text-stone-400">{k}</dt>
              <dd className="text-right font-medium">{v ?? '—'}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-stone-300 p-4 dark:border-stone-700">
          <FileText className="h-8 w-8 shrink-0 text-stone-400" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium">{item.originalName}</p>
            <p className="text-xs text-stone-500">{formatBytes(item.size)}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => onOpenFile(item)}>
            <ExternalLink className="h-4 w-4" /> Open
          </Button>
        </div>
        <Alert tone="info">Check that the name and register number on the document match the student’s details.</Alert>
        {item.note && <Alert tone="error" title="Rejection reason">{item.note}</Alert>}
      </div>
    </Modal>
  );
}

function RejectModal({ item, onClose, onConfirm }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!item) return null;

  const close = () => {
    setNote('');
    setError('');
    onClose();
  };

  async function confirm() {
    if (note.trim().length < 10) return setError('Explain what the student needs to fix (at least 10 characters).');
    setBusy(true);
    try {
      await onConfirm(note.trim());
      setNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title="Reject document"
      description="The student will see this reason and can upload again."
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} loading={busy}>
            Reject
          </Button>
        </>
      }
    >
      <Field label="Reason" htmlFor="rej" error={error}>
        <Textarea
          id="rej"
          rows={3}
          value={note}
          error={error}
          onChange={(e) => {
            setNote(e.target.value);
            setError('');
          }}
          placeholder="e.g. The certificate is older than 12 months."
        />
      </Field>
    </Modal>
  );
}
