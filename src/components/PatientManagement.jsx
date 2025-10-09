import { useState, useEffect } from 'react'
import { Row, Col, Card, Tabs, Tab, Form, Button, Table, Alert } from 'react-bootstrap'
import { supabase } from '../supabase'

const PatientManagement = () => {
  const [patients, setPatients] = useState([])
  const [drugs, setDrugs] = useState([])
  const [filteredDrugs, setFilteredDrugs] = useState([])
  const [currentPrescription, setCurrentPrescription] = useState([])
  const [selectedDrug, setSelectedDrug] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [frequency, setFrequency] = useState(2) // BD by default
  const [days, setDays] = useState(1)
  const [quantity, setQuantity] = useState(1)
  const [dose, setDose] = useState(1) // Default to whole tablet
  const [instructions, setInstructions] = useState('')
  const [consultationFee, setConsultationFee] = useState(500)
  const [alert, setAlert] = useState({ show: false, message: '', variant: 'success' })

  useEffect(() => {
    fetchPatients()
    fetchDrugs()
    loadConsultationFee()
  }, [])

  useEffect(() => {
    filterDrugs()
  }, [searchTerm, drugs])

  const fetchPatients = async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (!error) {
      setPatients(data)
    }
  }

  const fetchDrugs = async () => {
    const { data, error } = await supabase
      .from('drugs')
      .select('*')
      .order('name')
    
    if (!error) {
      setDrugs(data)
      setFilteredDrugs(data)
    }
  }

  const filterDrugs = () => {
    if (!searchTerm) {
      setFilteredDrugs(drugs)
      return
    }
    
    const filtered = drugs.filter(drug => 
      drug.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredDrugs(filtered)
  }

  const loadConsultationFee = () => {
    const savedFee = localStorage.getItem('consultationFee')
    if (savedFee) {
      setConsultationFee(parseFloat(savedFee))
    }
  }

  const showAlert = (message, variant = 'success') => {
    setAlert({ show: true, message, variant })
    setTimeout(() => setAlert({ show: false, message: '', variant: 'success' }), 3000)
  }

  // Calculate quantity based on dose - FIXED: Single function
  const calculateQuantity = () => {
    // Calculate total tablets needed (dose is already numeric)
    const totalTablets = frequency * days * quantity * dose
    
    // Round to 2 decimal places for display, but keep precise for calculation
    return {
      totalTablets: Math.round(totalTablets * 100) / 100,
      doseMultiplier: dose // Just return the numeric dose value
    }
  }

  const addToPrescription = () => {
    if (!selectedDrug) {
      showAlert('Please select a drug', 'danger')
      return
    }

    const drug = drugs.find(d => d.id === parseInt(selectedDrug))
    if (!drug) {
      showAlert('Selected drug not found', 'danger')
      return
    }

    const { totalTablets, doseMultiplier } = calculateQuantity()
    
    // FIX: Use correct stock column name - check if it's 'stock' or 'stock_quantity'
    const currentStock = drug.stock || drug.stock_quantity
    
    // Check stock availability
    if (totalTablets > currentStock) {
      showAlert(`Insufficient stock. Available: ${currentStock}, Required: ${totalTablets}`, 'danger')
      return
    }

    if (currentPrescription.some(item => item.drugId === drug.id)) {
      showAlert('This drug is already in the prescription', 'danger')
      return
    }

    const newItem = {
      drugId: drug.id,
      drugName: drug.name,
      frequency,
      days,
      quantityPerTime: quantity,
      dose,
      doseMultiplier,
      totalQuantity: totalTablets,
      instructions,
      unitPrice: drug.unit_price,
      totalPrice: totalTablets * drug.unit_price,
      currentStock: currentStock // Store current stock for reference
    }

    setCurrentPrescription([...currentPrescription, newItem])
    setInstructions('')
    setSearchTerm('')
    setSelectedDrug('')
    showAlert('Drug added to prescription', 'success')
  }

  const removeFromPrescription = (index) => {
    const newPrescription = [...currentPrescription]
    newPrescription.splice(index, 1)
    setCurrentPrescription(newPrescription)
  }

  const calculateTotal = () => {
    const drugsTotal = currentPrescription.reduce((sum, item) => sum + item.totalPrice, 0)
    return {
      drugsTotal,
      consultationFee,
      grandTotal: drugsTotal + consultationFee
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const patientData = {
      name: formData.get('name'),
      age: parseInt(formData.get('age')),
      gender: formData.get('gender'),
      symptoms: formData.get('symptoms'),
      diagnosis: formData.get('diagnosis')
    }
    
    if (!patientData.name || !patientData.age || !patientData.gender) {
      showAlert('Please fill in all required patient details', 'danger')
      return
    }

    if (currentPrescription.length === 0) {
      if (!confirm('No drugs added to prescription. Continue anyway?')) {
        return
      }
    }

    try {
      // 1. Save patient details
      const { data: patient, error: patientError } = await supabase
        .from('patients')
        .insert([patientData])
        .select()
        .single()

      if (patientError) throw patientError

      console.log('Patient saved:', patient.id)

      // 2. Save prescription items and update drug stocks
      if (currentPrescription.length > 0) {
        for (const item of currentPrescription) {
          console.log('Processing prescription item:', item)

          // First, get the current drug to verify stock
          const { data: currentDrug, error: drugError } = await supabase
            .from('drugs')
            .select('*')
            .eq('id', item.drugId)
            .single()

          if (drugError) {
            console.error('Error fetching drug:', drugError)
            throw drugError
          }

          // FIX: Use correct stock column name
          const currentStock = currentDrug.stock || currentDrug.stock_quantity
          console.log('Current drug stock:', currentStock)
          console.log('Quantity to deduct:', item.totalQuantity)

          // Check stock again before proceeding
          if (item.totalQuantity > currentStock) {
            throw new Error(`Insufficient stock for ${item.drugName}. Available: ${currentStock}, Required: ${item.totalQuantity}`)
          }

          // Save prescription item
          const { error: prescriptionError } = await supabase
            .from('prescriptions')
            .insert({
              patient_id: patient.id,
              drug_id: item.drugId,
              frequency: item.frequency,
              days: item.days,
              quantity_per_time: item.quantityPerTime,
              dose: item.dose,
              total_quantity: item.totalQuantity,
              instructions: item.instructions
            })

          if (prescriptionError) {
            console.error('Error saving prescription:', prescriptionError)
            throw prescriptionError
          }

          console.log('Prescription saved for drug:', item.drugName)

          // Update drug stock - FIX: Use correct stock column name
          const newStock = currentStock - item.totalQuantity
          console.log('Updating stock from', currentStock, 'to', newStock)

          const { error: updateError } = await supabase
            .from('drugs')
            .update({ 
              stock: newStock,
              stock_quantity: newStock // Update both if they exist
            })
            .eq('id', item.drugId)

          if (updateError) {
            console.error('Error updating stock:', updateError)
            throw updateError
          }

          console.log('Stock updated successfully for:', item.drugName)
        }
      }

      // 3. Save billing information
      const totals = calculateTotal()
      const { error: billingError } = await supabase
        .from('bills')
        .insert({
          patient_id: patient.id,
          drugs_total: totals.drugsTotal,
          consultation_fee: totals.consultationFee,
          grand_total: totals.grandTotal
        })

      if (billingError) {
        console.error('Error saving bill:', billingError)
        throw billingError
      }

      console.log('Bill saved successfully')

      showAlert('Patient record saved successfully! Stock updated.', 'success')
      
      // Reset form
      e.target.reset()
      setCurrentPrescription([])
      setSearchTerm('')
      setSelectedDrug('')
      setDose(1) // Reset to default dose
      
      // Reload patients list and drugs (to refresh stock)
      await fetchPatients()
      await fetchDrugs() // This will refresh the drug list with updated stock

      console.log('Form reset and data reloaded')

    } catch (error) {
      console.error('Error saving patient record:', error)
      showAlert(`Error: ${error.message}`, 'danger')
    }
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

  const getDoseText = (doseValue) => {
    switch(doseValue) {
      case 1: return 'Whole tablet'
      case 0.5: return 'Half tablet'
      case 0.25: return 'Quarter tablet'
      case 0.75: return 'Three-quarter tablet'
      default: return `${doseValue} tablet${doseValue !== 1 ? 's' : ''}`
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Patient Management</h2>
        <Button variant="primary" onClick={() => window.location.reload()}>
          <i className="fas fa-plus me-1"></i> New Patient
        </Button>
      </div>

      {alert.show && (
        <Alert variant={alert.variant} className="mb-3">
          {alert.message}
        </Alert>
      )}

      <Card>
        <Card.Header>
          <Tabs defaultActiveKey="current" id="patient-tabs">
            <Tab eventKey="current" title="Current Patient">
              <Form onSubmit={handleSubmit} id="patient-form">
                <Row className="mb-4">
                  <Col md={6}>
                    <h4>Patient Details</h4>
                    <Row>
                      <Col md={6} className="mb-3">
                        <Form.Label>Name *</Form.Label>
                        <Form.Control type="text" name="name" required />
                      </Col>
                      <Col md={3} className="mb-3">
                        <Form.Label>Age *</Form.Label>
                        <Form.Control type="number" name="age" required />
                      </Col>
                      <Col md={3} className="mb-3">
                        <Form.Label>Gender *</Form.Label>
                        <Form.Select name="gender" required>
                          <option value="">Select</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </Form.Select>
                      </Col>
                    </Row>
                    <Form.Group className="mb-3">
                      <Form.Label>Symptoms</Form.Label>
                      <Form.Control as="textarea" rows={3} name="symptoms" />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Diagnosis</Form.Label>
                      <Form.Control as="textarea" rows={3} name="diagnosis" />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <h4>Prescription</h4>
                    <Row className="mb-3">
                      <Col md={8}>
                        <Form.Label>Search Drug</Form.Label>
                        <Form.Control
                          type="text"
                          placeholder="Type to search drugs..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                      </Col>
                      <Col md={4}>
                        <Form.Label>Available Stock</Form.Label>
                        <div className="form-control-plaintext">
                          {selectedDrug ? 
                            (() => {
                              const drug = drugs.find(d => d.id === parseInt(selectedDrug));
                              return drug ? (drug.stock || drug.stock_quantity) : '-';
                            })() 
                            : '-'}
                        </div>
                      </Col>
                    </Row>
                    
                    {searchTerm && (
                      <div className="mb-3">
                        <Form.Label>Select Drug</Form.Label>
                        <Form.Select 
                          value={selectedDrug} 
                          onChange={(e) => setSelectedDrug(e.target.value)}
                          size="sm"
                        >
                          <option value="">Select a drug</option>
                          {filteredDrugs.map(drug => (
                            <option key={drug.id} value={drug.id}>
                              {drug.name} (Stock: {drug.stock || drug.stock_quantity}, Rs.{drug.unit_price})
                            </option>
                          ))}
                        </Form.Select>
                      </div>
                    )}

                    <Row className="mb-3">
                      <Col md={3}>
                        <Form.Label>Frequency</Form.Label>
                        <Form.Select 
                          value={frequency} 
                          onChange={(e) => setFrequency(parseInt(e.target.value))}
                        >
                          <option value={1}>OD (1x/day)</option>
                          <option value={2}>BD (2x/day)</option>
                          <option value={3}>TDS (3x/day)</option>
                          <option value={4}>QDS (4x/day)</option>
                          <option value={5}>5X (5x/day)</option>
                        </Form.Select>
                      </Col>
                      <Col md={2}>
                        <Form.Label>Days</Form.Label>
                        <Form.Control 
                          type="number" 
                          value={days} 
                          onChange={(e) => setDays(parseInt(e.target.value))}
                          min="1" 
                        />
                      </Col>
                      <Col md={2}>
                        <Form.Label>Quantity</Form.Label>
                        <Form.Control 
                          type="number" 
                          value={quantity} 
                          onChange={(e) => setQuantity(parseInt(e.target.value))}
                          min="1" 
                        />
                      </Col>
                      <Col md={3}>
                        <Form.Label>Dose</Form.Label>
                        <Form.Select 
                          value={dose} 
                          onChange={(e) => setDose(parseFloat(e.target.value))}
                        >
                          <option value={1}>Whole (1)</option>
                          <option value={0.5}>Half (1/2)</option>
                          <option value={0.25}>Quarter (1/4)</option>
                          <option value={0.75}>Three-quarter (3/4)</option>
                        </Form.Select> {/* FIXED: Added closing tag */}
                      </Col>
                      <Col md={2}>
                        <Form.Label>Total</Form.Label>
                        <div className="form-control-plaintext text-center fw-bold">
                          {calculateQuantity().totalTablets}
                        </div>
                      </Col>
                    </Row>
                    <Form.Group className="mb-3">
                      <Form.Label>Instructions</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Additional instructions" 
                      />
                    </Form.Group>
                    <Button 
                      variant="primary" 
                      className="w-100" 
                      onClick={addToPrescription}
                      type="button"
                    >
                      <i className="fas fa-plus me-1"></i> Add to Prescription
                    </Button>
                  </Col>
                </Row>

                {/* Rest of your JSX remains the same */}
                <Row>
                  <Col md={6}>
                    <Card>
                      <Card.Header>
                        Current Prescription 
                        {currentPrescription.length > 0 && ` (${currentPrescription.length} items)`}
                      </Card.Header>
                      <Card.Body>
                        {currentPrescription.length === 0 ? (
                          <p className="text-muted">No drugs added to prescription</p>
                        ) : (
                          currentPrescription.map((item, index) => (
                            <div key={index} className="prescription-item">
                              <div className="d-flex justify-content-between align-items-start">
                                <div>
                                  <strong>{item.drugName}</strong><br/>
                                  <small>
                                    {getFrequencyText(item.frequency)} for {item.days} days, {item.quantityPerTime} {getDoseText(item.dose)} at a time
                                  </small><br/>
                                  <small>Total: {item.totalQuantity} tablets (Rs.{item.totalPrice.toFixed(2)})</small><br/>
                                  <small className="text-info">Stock will reduce by: {item.totalQuantity} tablets</small>
                                  {item.instructions && (
                                    <><br/><small>Instructions: {item.instructions}</small></>
                                  )}
                                </div>
                                <Button 
                                  variant="outline-danger" 
                                  size="sm"
                                  onClick={() => removeFromPrescription(index)}
                                >
                                  <i className="fas fa-times"></i>
                                </Button>
                              </div>
                            </div>
                          ))
                        )}
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={6}>
                    <Card>
                      <Card.Header>Billing Summary</Card.Header>
                      <Card.Body>
                        <div className="d-flex justify-content-between mb-2">
                          <span>Drugs Total:</span>
                          <span>Rs.{calculateTotal().drugsTotal.toFixed(2)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-2 consultation-fee">
                          <span>Consultation Fee:</span>
                          <span>Rs.{calculateTotal().consultationFee.toFixed(2)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-2 fw-bold">
                          <span>Grand Total:</span>
                          <span>Rs.{calculateTotal().grandTotal.toFixed(2)}</span>
                        </div>
                        <Button type="submit" variant="success" className="w-100 mt-3">
                          <i className="fas fa-save me-1"></i> Save Patient Record & Update Stock
                        </Button>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>
              </Form>
            </Tab>
            <Tab eventKey="previous" title="Previous Visits">
              <div className="d-flex mb-3">
                <Form.Control 
                  type="text" 
                  placeholder="Search patients..." 
                  className="me-2"
                />
                <Button variant="outline-secondary">
                  <i className="fas fa-search"></i>
                </Button>
              </div>
              <Table hover>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Diagnosis</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map(patient => (
                    <tr key={patient.id}>
                      <td>{new Date(patient.created_at).toLocaleDateString()}</td>
                      <td>{patient.name}</td>
                      <td>{patient.age}</td>
                      <td>{patient.diagnosis || '-'}</td>
                      <td>
                        <Button variant="outline-primary" size="sm">
                          <i className="fas fa-eye"></i>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {patients.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center">No previous patients found</td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </Tab>
          </Tabs>
        </Card.Header>
      </Card>
    </div>
  )
}

export default PatientManagement
