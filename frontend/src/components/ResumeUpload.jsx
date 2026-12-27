import { useState } from 'react'
import api from '../api/axios'

const COMMON_ROLES = [
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Analyst', 'Data Scientist', 'Business Analyst',
  'Software Engineer', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager'
]

const ResumeUpload = ({ onRoleSelected }) => {
  const [step, setStep] = useState('choose')
  const [suggestions, setSuggestions] = useState([])
  const [selectedRole, setSelectedRole] = useState('')
  const [manualRole, setManualRole] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [fileName, setFileName] = useState('')

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.type !== 'application/pdf') return setError('Only PDF files are allowed')
    if (file.size > 5 * 1024 * 1024) return setError('File size must be under 5MB')

    setFileName(file.name); setError(''); setLoading(true); setStep('uploading')

    const formData = new FormData()
    formData.append('resume', file)

    try {
      const { data } = await api.post('/users/analyze-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setSuggestions(data.suggestions); setStep('suggestions')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to analyze resume. Try again.')
      setStep('choose')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmRole = async (role) => {
    setLoading(true)
    try {
      const { data } = await api.put('/users/set-role', { role })
      onRoleSelected(data.user)
    } catch {
      setError('Failed to set role. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleManualSubmit = async () => {
    const role = manualRole || selectedRole
    if (!role) return setError('Please select or type a role')
    await handleConfirmRole(role)
  }

  if (step === 'choose') return (
    <div className="dark-card" style={{ padding: '20px', marginBottom: '16px' }}>
      <h2 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
        Set your target role
      </h2>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Upload your resume for AI suggestions, or pick a role manually.
      </p>

      {error && (
        <div style={{
          background: 'var(--danger-bg)', border: '0.5px solid var(--danger-border)',
          borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
          color: 'var(--danger-text)', marginBottom: '14px'
        }}>{error}</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <label style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: '24px 16px', borderRadius: '14px',
          border: '1.5px dashed var(--border-accent)', cursor: 'pointer',
          background: 'var(--accent-light)', transition: 'all 0.2s'
        }}>
          <div style={{ fontSize: '28px', marginBottom: '8px' }}>📄</div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#818CF8', marginBottom: '4px' }}>Upload Resume</p>
          <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>PDF only, max 5MB</p>
          <p style={{ fontSize: '11px', color: '#818CF8', marginTop: '6px' }}>AI suggests matching roles</p>
          <input type="file" accept=".pdf" style={{ display: 'none' }} onChange={handleFileUpload} />
        </label>

        <button onClick={() => setStep('manual')} style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: '24px 16px', borderRadius: '14px',
          border: '1.5px dashed var(--border)', cursor: 'pointer',
          background: 'transparent', transition: 'all 0.2s'
        }}>
          <div style={{ fontSize: '28px', marginBottom: '8px' }}>🎯</div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>Choose Manually</p>
          <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Skip resume upload</p>
          <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>Pick from common roles</p>
        </button>
      </div>
    </div>
  )

  if (step === 'uploading') return (
    <div className="dark-card" style={{ padding: '32px', marginBottom: '16px', textAlign: 'center' }}>
      <div style={{ width: '36px', height: '36px', border: '3px solid #4F46E5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 14px' }} />
      <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
        Analyzing your resume...
      </p>
      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{fileName}</p>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>AI is reading your skills and experience</p>
    </div>
  )

  if (step === 'suggestions') return (
    <div className="dark-card" style={{ padding: '20px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '18px' }}>🤖</span>
        <h2 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>AI Role Suggestions</h2>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Based on your resume, here are your best matching roles.
      </p>

      {error && (
        <div style={{
          background: 'var(--danger-bg)', border: '0.5px solid var(--danger-border)',
          borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
          color: 'var(--danger-text)', marginBottom: '14px'
        }}>{error}</div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
        {suggestions.map((s, i) => (
          <button key={i} onClick={() => handleConfirmRole(s.role)} disabled={loading}
            style={{
              textAlign: 'left', padding: '14px 16px', borderRadius: '12px', cursor: 'pointer',
              border: '0.5px solid var(--border)', background: 'transparent',
              transition: 'all 0.2s', opacity: loading ? 0.6 : 1
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--border-accent)'
              e.currentTarget.style.background = 'var(--accent-light)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.background = 'transparent'
            }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{s.role}</p>
              <span style={{ fontSize: '12px', color: '#818CF8' }}>Select →</span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.reason}</p>
          </button>
        ))}
      </div>

      <button onClick={() => setStep('manual')} style={{
        background: 'transparent', border: 'none', fontSize: '13px',
        color: 'var(--text-secondary)', cursor: 'pointer', textDecoration: 'underline'
      }}>None of these? Choose manually instead</button>
    </div>
  )

  if (step === 'manual') return (
    <div className="dark-card" style={{ padding: '20px', marginBottom: '16px' }}>
      <h2 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px' }}>
        Choose your target role
      </h2>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Select from the list or type your own role.
      </p>

      {error && (
        <div style={{
          background: 'var(--danger-bg)', border: '0.5px solid var(--danger-border)',
          borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
          color: 'var(--danger-text)', marginBottom: '14px'
        }}>{error}</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '14px' }}>
        {COMMON_ROLES.map(role => (
          <button key={role} onClick={() => setSelectedRole(role)} style={{
            textAlign: 'left', fontSize: '12px', padding: '10px 12px', borderRadius: '10px',
            border: `0.5px solid ${selectedRole === role ? 'var(--border-accent)' : 'var(--border)'}`,
            background: selectedRole === role ? 'var(--accent-light)' : 'transparent',
            color: selectedRole === role ? '#818CF8' : 'var(--text-secondary)',
            cursor: 'pointer', fontWeight: selectedRole === role ? 500 : 400, transition: 'all 0.15s'
          }}>{role}</button>
        ))}
      </div>

      <div style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
          Or type a custom role
        </label>
        <input type="text" value={manualRole}
          onChange={(e) => { setManualRole(e.target.value); setSelectedRole('') }}
          placeholder="e.g. Cloud Engineer, QA Analyst..."
          className="dark-input" />
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button onClick={handleManualSubmit}
          disabled={loading || (!selectedRole && !manualRole)}
          className="btn-accent"
          style={{ flex: 1, padding: '11px', fontSize: '13px', borderRadius: '10px' }}>
          {loading ? 'Saving...' : 'Confirm Role'}
        </button>
        <button onClick={() => setStep('choose')} style={{
          padding: '11px 16px', borderRadius: '10px', cursor: 'pointer',
          border: '0.5px solid var(--border)', background: 'transparent',
          fontSize: '13px', color: 'var(--text-secondary)'
        }}>Back</button>
      </div>
    </div>
  )
}

export default ResumeUpload