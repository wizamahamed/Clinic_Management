import { useState, useEffect } from 'react'
import { Modal, Button, Form } from 'react-bootstrap'
import { supabase } from '../../supabase'

const EditDrugModal = ({ show, handleClose, drug, onDrugUpdated }) => {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')

  useEffect(() => {
    if (drug) {
      setName(drug.name)
      setPrice(drug.unit_price)
      setStock(drug.stock)
    }
  }, [drug])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const { error } = await supabase
      .from('drugs')
      .update({
        name: name,
        unit_price: parseFloat(price),
        stock: parseInt(stock)
      })
      .eq('id', drug.id)
    
    if (!error) {
      onDrugUpdated()
      handleClose()
    }
  }

  return (
    <Modal show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Edit Drug</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>Drug Name *</Form.Label>
            <Form.Control 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required 
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Unit Price (Rs.) *</Form.Label>
            <Form.Control 
              type="number" 
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required 
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Current Stock *</Form.Label>
            <Form.Control 
              type="number" 
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required 
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Update Drug
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EditDrugModal
