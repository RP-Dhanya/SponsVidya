import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import DocumentUpload from '../../components/DocumentUpload';
import { Alert, Button, Card, PageHeader } from '../../components/ui';
import { VerificationBadge, VerificationTracker } from '../../components/verification';
import { useAuth } from '../../context/AuthContext';
import { useDocumentSync } from '../../context/DocumentSyncContext';
import { useCurrentStudent } from '../../hooks/useProfile';
import { api } from '../../lib/api';
import { LAYERS, LAYER_META } from '../../lib/constants';
import { SERVER_TYPE } from '../../lib/documents';
import { formatBytes, formatDate } from '../../lib/utils';

export default function StudentVerification() {
  const student = useCurrentStudent();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Upload all three documents (PDF, JPG or PNG, each under 5 MB). The college admin verifies each one."
      />
      <Card className="p-5">
        <VerificationTracker student={student} />
      </Card>
      <div className="grid gap-6 xl:grid-cols-3">
        {LAYERS.map((layer) => (
          <DocumentCard key={layer} student={student} layer={layer} />
        ))}
      </div>
    </div>
  );
}

function DocumentCard({ student, layer }) {
  const { refresh } = useDocumentSync();
  const { studentToken } = useAuth();
  const v = student.verification[layer];
  const { long, desc, icon: Icon } = LAYER_META[layer];
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null); // { message, issues }
  const [progress, setProgress] = useState(null);
  const [replacing, setReplacing] = useState(false);
  const [success, setSuccess] = useState('');

  const editable = v.status === 'not_submitted' || v.status === 'rejected' || replacing;

  async function submit() {
    if (!file) return setError({ message: 'Choose the document first.', issues: [] });
    setError(null);
    setSuccess('');
    setProgress(0);
    try {
      const res = await api.uploadDocument(studentToken, student.regNo, SERVER_TYPE[layer], file, setProgress);
      setSuccess(res.message);
      setFile(null);
      setReplacing(false);
      await refresh();
    } catch (err) {
      setError({ message: err.message, issues: err.issues ?? [] });
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{long}</h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">{desc}</p>
        </div>
      </div>
      <div className="mt-3">
        <VerificationBadge status={v.status} />
      </div>

      <div className="mt-4 flex-1 space-y-4">
        {!editable ? (
          <>
            <dl className="space-y-2 rounded-xl bg-stone-900/[0.03] p-3 text-sm dark:bg-white/[0.03]">
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500 dark:text-stone-400">File</dt>
                <dd className="truncate text-right font-medium">
                  {v.document ? `${v.document.name} (${formatBytes(v.document.size)})` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500 dark:text-stone-400">Submitted</dt>
                <dd className="font-medium">{formatDate(v.submittedAt)}</dd>
              </div>
            </dl>
            {success && <Alert tone="success">{success}</Alert>}
            {v.status === 'pending' && (
              <Alert
                tone="info"
                action={
                  <Button size="sm" variant="secondary" onClick={() => { setReplacing(true); setSuccess(''); }}>
                    Replace
                  </Button>
                }
              >
                Pending — waiting for the admin to verify.
              </Alert>
            )}
            {v.status === 'verified' && <Alert tone="success">Verified on {formatDate(v.reviewedAt)}.</Alert>}
          </>
        ) : (
          <>
            {v.status === 'rejected' && !replacing && (
              <Alert tone="error" title="Rejected — please upload again">
                {v.note || 'The document could not be verified.'}
              </Alert>
            )}
            {error && (
              <Alert tone="error" title={error.message}>
                {error.issues.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {error.issues.map((i) => (
                      <li key={i.code}>{i.message}</li>
                    ))}
                  </ul>
                )}
              </Alert>
            )}
            <DocumentUpload
              value={file}
              progress={progress}
              disabled={busy}
              onChange={(f) => {
                setFile(f);
                setError(null);
              }}
              label={`Choose ${long.toLowerCase()}`}
            />
            <div className="flex gap-2">
              {replacing && (
                <Button variant="secondary" onClick={() => { setReplacing(false); setFile(null); setError(null); }} disabled={busy}>
                  Cancel
                </Button>
              )}
              <Button className="flex-1" onClick={submit} loading={busy} disabled={!file}>
                <ShieldCheck className="h-4 w-4" /> Submit for verification
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
