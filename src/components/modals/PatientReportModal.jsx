import { useState, useEffect } from 'react'
import { Modal, Button, Table } from 'react-bootstrap'
import { supabase } from '../../supabase'

const PatientReportModal = ({ show, handleClose, patientId }) => {
  const [patient, setPatient] = useState(null)
  const [prescription, setPrescription] = useState([])
  const [bill, setBill] = useState(null)

  useEffect(() => {
    if (patientId) {
      fetchPatientData()
    }
  }, [patientId])

  const fetchPatientData = async () => {
    // Fetch patient details
    const { data: patientData, error: patientError } = await supabase
      .from('patients')
      .select('*')
      .eq('id', patientId)
      .single()

    if (!patientError) {
      setPatient(patientData)
    }

    // Fetch prescription
    const { data: prescriptionData, error: prescriptionError } = await supabase
      .from('prescriptions')
      .select(`
        *,
        drugs (name, unit_price)
      `)
      .eq('patient_id', patientId)

    if (!prescriptionError) {
      setPrescription(prescriptionData)
    }

    // Fetch bill
    const { data: billData, error: billError } = await supabase
      .from('bills')
      .select('*')
      .eq('patient_id', patientId)
      .single()

    if (!billError) {
      setBill(billData)
    }
  }

  const printReport = () => {
    window.print()
  }

  const getFrequencyText = (frequency) => {
    switch(frequency) {
      case 1: return 'OD (1x/day)'
      case 2: return 'BD (2x/day)'
      case 3: return 'TDS (3x/day)'
      case 4: return 'QDS (4x/day)'
      case 5: return '5X (5x/day)'
      default: return `${frequency}x/day`
    }
  }

  if (!patient) return null

  return (
    <Modal show={show} onHide={handleClose} size="lg">
      <Modal.Header closeButton className="no-print">
        <Modal.Title>Patient Report</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="text-center no-print">
          <Button variant="primary" onClick={printReport} className="mb-3">
            <i className="fas fa-print me-1"></i> Print Report
          </Button>
        </div>

        <div id="report-content">
          <div className="text-center mb-4">
            <h2>Clinic Management System</h2>
            <p>Patient Visit Report</p>
          </div>

          <div className="row mb-4">
            <div className="col-md-6">
              <h4>Patient Details</h4>
              <p><strong>Name:</strong> {patient.name}</p>
              <p><strong>Age:</strong> {patient.age}</p>
              <p><strong>Gender:</strong> {patient.gender}</p>
              <p><strong>Date:</strong> {new Date(patient.created_at).toLocaleDateString()}</p>
            </div>
            <div className="col-md-6">
              <h4>Medical Information</h4>
              <p><strong>Symptoms:</strong> {patient.symptoms || 'Not specified'}</p>
              <p><strong>Diagnosis:</strong> {patient.diagnosis || 'Not specified'}</p>
            </div>
          </div>

          {prescription.length > 0 && (
            <div className="mb-4">
              <h4>Prescription</h4>
              <Table striped bordered>
                <thead>
                  <tr>
                    <th>Drug Name</th>
                    <th>Frequency</th>
                    <th>Duration</th>
                    <th>Quantity</th>
                    <th>Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {prescription.map(item => (
                    <tr key={item.id}>
                      <td>{item.drugs.name}</td>
                      <td>{getFrequencyText(item.frequency)}</td>
                      <td>{item.days} days</td>
                      <td>{item.total_quantity} tablets</td>
                      <td>{item.instructions || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}

          {bill && (
            <div className="mb-4">
              <h4>Billing Summary</h4>
              <Table bordered>
                <tbody>
                  <tr>
                    <td><strong>Drugs Total:</strong></td>
                    <td>Rs.{bill.drugs_total.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Consultation Fee:</strong></td>
                    <td>Rs.{bill.consultation_fee.toFixed(2)}</td>
                  </tr>
                  <tr className="fw-bold">
                    <td><strong>Grand Total:</strong></td>
                    <td>Rs.{bill.grand_total.toFixed(2)}</td>
                  </tr>
                </tbody>
              </Table>
            </div>
          )}

          <div className="mt-4 text-center">
            <p>Thank you for choosing our clinic!</p>
            <p className="print-only">Generated on: {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer className="no-print">
        <Button variant="secondary" onClick={handleClose}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

export default PatientReportModal
