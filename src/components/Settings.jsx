import { useState, useEffect } from 'react'
import { Card, Form, Button, Alert } from 'react-bootstrap'
import { supabase } from '../supabase'

const Settings = () => {
  const [consultationFee, setConsultationFee] = useState(500)
  const [lowStockThreshold, setLowStockThreshold] = useState(10)
  const [showAlert, setShowAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState('')
  const [alertVariant, setAlertVariant] = useState('success')

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = () => {
    // Load settings from localStorage (or from Supabase in a real app)
    const savedFee = localStorage.getItem('consultationFee')
    const savedThreshold = localStorage.getItem('lowStockThreshold')
    
    if (savedFee) {
      setConsultationFee(parseFloat(savedFee))
    }
    
    if (savedThreshold) {
      setLowStockThreshold(parseInt(savedThreshold))
    }
  }

  const saveSettings = (e) => {
    e.preventDefault()
    
    if (isNaN(consultationFee) || isNaN(lowStockThreshold)) {
      showAlertMessage('Please enter valid values for all settings', 'danger')
      return
    }
    
    // Save settings to localStorage (or to Supabase in a real app)
    localStorage.setItem('consultationFee', consultationFee)
    localStorage.setItem('lowStockThreshold', lowStockThreshold)
    
    showAlertMessage('Settings saved successfully!', 'success')
  }

  const showAlertMessage = (message, variant) => {
    setAlertMessage(message)
    setAlertVariant(variant)
    setShowAlert(true)
    
    // Hide alert after 3 seconds
    setTimeout(() => {
      setShowAlert(false)
    }, 3000)
  }

  const exportData = async () => {
    try {
      // Export drugs data
      const { data: drugsData, error: drugsError } = await supabase
        .from('drugs')
        .select('*')
      
      if (drugsError) throw drugsError
      
      // Export patients data
      const { data: patientsData, error: patientsError } = await supabase
        .from('patients')
        .select('*')
      
      if (patientsError) throw patientsError
      
      // Create JSON object with all data
      const exportData = {
        drugs: drugsData,
        patients: patientsData,
        exportedAt: new Date().toISOString()
      }
      
      // Convert to JSON string
      const jsonString = JSON.stringify(exportData, null, 2)
      
      // Create download link
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.setAttribute('href', url)
      link.setAttribute('download', `clinic_backup_${new Date().toISOString().split('T')[0]}.json`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      showAlertMessage('Data exported successfully!', 'success')
    } catch (error) {
      console.error('Error exporting data:', error)
      showAlertMessage('Error exporting data. Please check console for details.', 'danger')
    }
  }

  const importData = (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        const importData = JSON.parse(event.target.result)
        
        // Import drugs data
        if (importData.drugs && importData.drugs.length > 0) {
          const { error: drugsError } = await supabase
            .from('drugs')
            .upsert(importData.drugs)
          
          if (drugsError) throw drugsError
        }
        
        // Import patients data
        if (importData.patients && importData.patients.length > 0) {
          const { error: patientsError } = await supabase
            .from('patients')
            .upsert(importData.patients)
          
          if (patientsError) throw patientsError
        }
        
        showAlertMessage('Data imported successfully!', 'success')
        
        // Clear file input
        e.target.value = ''
      } catch (error) {
        console.error('Error importing data:', error)
        showAlertMessage('Error importing data. Please check console for details.', 'danger')
      }
    }
    reader.readAsText(file)
  }

  const clearAllData = async () => {
    if (!window.confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      return
    }
    
    try {
      // Clear patients data
      const { error: patientsError } = await supabase
        .from('patients')
        .delete()
        .neq('id', 0) // Delete all records
      
      if (patientsError) throw patientsError
      
      // Clear prescriptions data
      const { error: prescriptionsError } = await supabase
        .from('prescriptions')
        .delete()
        .neq('id', 0)
      
      if (prescriptionsError) throw prescriptionsError
      
      // Clear bills data
      const { error: billsError } = await supabase
        .from('bills')
        .delete()
        .neq('id', 0)
      
      if (billsError) throw billsError
      
      // Note: We don't clear drugs data as it's needed for the inventory
      
      showAlertMessage('All data cleared successfully!', 'success')
    } catch (error) {
      console.error('Error clearing data:', error)
      showAlertMessage('Error clearing data. Please check console for details.', 'danger')
    }
  }

  return (
    <div>
      <h2 className="mb-4">Settings</h2>
      
      {showAlert && (
        <Alert variant={alertVariant} className="mb-3">
          {alertMessage}
        </Alert>
      )}
      
      <Card>
        <Card.Header>Clinic Configuration</Card.Header>
        <Card.Body>
          <Form onSubmit={saveSettings}>
            <div className="row mb-3">
              <div className="col-md-6">
                <Form.Label>Doctor Consultation Fee (Rs.)</Form.Label>
                <Form.Control 
                  type="number" 
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(parseFloat(e.target.value))}
                  min="0" 
                  step="50" 
                  required 
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Low Stock Threshold</Form.Label>
                <Form.Control 
                  type="number" 
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(parseInt(e.target.value))}
                  min="1" 
                  required 
                />
                <Form.Text className="text-muted">
                  Number of units below which stock is considered low
                </Form.Text>
              </div>
            </div>
            <Button variant="primary" type="submit">
              <i className="fas fa-save me-1"></i> Save Settings
            </Button>
          </Form>
        </Card.Body>
      </Card>

      <Card className="mt-4">
        <Card.Header>Data Management</Card.Header>
        <Card.Body>
          <div className="row">
            <div className="col-md-4 mb-3">
              <Button variant="outline-primary" className="w-100" onClick={exportData}>
                <i className="fas fa-file-export me-1"></i> Export Data
              </Button>
            </div>
            <div className="col-md-4 mb-3">
              <Form.Group>
                <Form.Label className="d-block">Import Data</Form.Label>
                <Form.Control 
                  type="file" 
                  accept=".json"
                  onChange={importData}
                />
              </Form.Group>
            </div>
            <div className="col-md-4 mb-3">
              <Button variant="outline-danger" className="w-100" onClick={clearAllData}>
                <i className="fas fa-trash me-1"></i> Clear All Data
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>
    </div>
  )
}

export default Settings
