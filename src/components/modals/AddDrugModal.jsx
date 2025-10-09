import { useState } from 'react'
import { Modal, Button, Form } from 'react-bootstrap'
import { supabase } from '../../supabase'

const AddDrugModal = ({ show, handleClose, onDrugAdded }) => {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const { error } = await supabase
      .from('drugs')
      .insert([
        { 
          name: name, 
          unit_price: parseFloat(price), 
          stock: parseInt(stock) 
        }
      ])
    
    if (!error) {
      onDrugAdded()
      handleClose()
      resetForm()
    }
  }

  const resetForm = () => {
    setName('')
    setPrice('')
    setStock('')
  }

  return (
    <Modal show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Add New Drug</Modal.Title>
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
            <Form.Label>Initial Stock *</Form.Label>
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
            Save Drug
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AddDrugModal
