import { useState, useEffect } from 'react'
import { Card, Form, Button, Table } from 'react-bootstrap'
import { supabase } from '../supabase'
import PatientReportModal from './modals/PatientReportModal'

const Reports = () => {
  const [patientVisits, setPatientVisits] = useState([])
  const [filteredVisits, setFilteredVisits] = useState([])
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [showReportModal, setShowReportModal] = useState(false)
  const [selectedPatientId, setSelectedPatientId] = useState(null)

  useEffect(() => {
    fetchPatientVisits()
  }, [])

  useEffect(() => {
    filterVisits()
  }, [patientVisits, fromDate, toDate])

  const fetchPatientVisits = async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (!error) {
      setPatientVisits(data)
    }
  }

  const filterVisits = () => {
    let result = patientVisits
    
    if (fromDate) {
      result = result.filter(visit => 
        new Date(visit.created_at) >= new Date(fromDate)
      )
    }
    
    if (toDate) {
      // Add one day to include the end date
      const endDate = new Date(toDate)
      endDate.setDate(endDate.getDate() + 1)
      
      result = result.filter(visit => 
        new Date(visit.created_at) <= endDate
      )
    }
    
    setFilteredVisits(result)
  }

  const handleGenerateReport = () => {
    // This would generate a consolidated report
    // For now, we'll just show the filtered visits
    filterVisits()
  }

  const viewPatientReport = (patientId) => {
    setSelectedPatientId(patientId)
    setShowReportModal(true)
  }

  const exportData = () => {
    // Convert data to CSV format
    const headers = ['Date', 'Name', 'Age', 'Gender', 'Symptoms', 'Diagnosis']
    const csvData = filteredVisits.map(visit => [
      new Date(visit.created_at).toLocaleDateString(),
      visit.name,
      visit.age,
      visit.gender,
      visit.symptoms || '',
      visit.diagnosis || ''
    ])
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n')
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `patient_reports_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div>
      <h2 className="mb-4">Patient Reports</h2>
      
      <Card className="no-print">
        <Card.Header>Generate Report</Card.Header>
        <Card.Body>
          <div className="row mb-3">
            <div className="col-md-3">
              <Form.Label>From Date</Form.Label>
              <Form.Control 
                type="date" 
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <Form.Label>To Date</Form.Label>
              <Form.Control 
                type="date" 
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <Form.Label>Report Type</Form.Label>
              <Form.Select>
                <option>All Visits</option>
                <option>With Prescription</option>
                <option>Without Prescription</option>
              </Form.Select>
            </div>
            <div className="col-md-3 d-flex align-items-end">
              <Button variant="primary" onClick={handleGenerateReport}>
                <i className="fas fa-file-medical me-1"></i> Generate Report
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>

      {filteredVisits.length > 0 && (
        <Card className="mt-4">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <span>Patient Visits ({filteredVisits.length} records)</span>
            <Button variant="outline-primary" size="sm" onClick={exportData}>
              <i className="fas fa-file-export me-1"></i> Export CSV
            </Button>
          </Card.Header>
          <Card.Body>
            <Table striped hover>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Diagnosis</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVisits.map(visit => (
                  <tr key={visit.id}>
                    <td>{new Date(visit.created_at).toLocaleDateString()}</td>
                    <td>{visit.name}</td>
                    <td>{visit.age}</td>
                    <td>{visit.gender}</td>
                    <td>{visit.diagnosis || '-'}</td>
                    <td>
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        onClick={() => viewPatientReport(visit.id)}
                      >
                        <i className="fas fa-eye me-1"></i> View Report
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      )}

      <PatientReportModal 
        show={showReportModal}
        handleClose={() => setShowReportModal(false)}
        patientId={selectedPatientId}
      />
    </div>
  )
}

export default Reports