import { useState, useEffect } from 'react'
import { Row, Col, Card, Table, Button, Form, InputGroup } from 'react-bootstrap'
import { supabase } from '../supabase'
import AddDrugModal from './modals/AddDrugModal'
import EditDrugModal from './modals/EditDrugModal'

const DrugManagement = () => {
  const [drugs, setDrugs] = useState([])
  const [filteredDrugs, setFilteredDrugs] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [stockFilter, setStockFilter] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedDrug, setSelectedDrug] = useState(null)

  useEffect(() => {
    fetchDrugs()
  }, [])

  useEffect(() => {
    filterDrugs()
  }, [drugs, searchTerm, stockFilter])

  const fetchDrugs = async () => {
    const { data, error } = await supabase
      .from('drugs')
      .select('*')
      .order('name')
    
    if (!error) {
      setDrugs(data)
    }
  }

  const filterDrugs = () => {
    let result = drugs
    
    // Apply search filter
    if (searchTerm) {
      result = result.filter(drug => 
        drug.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }
    
    // Apply stock filter
    if (stockFilter !== 'all') {
      result = result.filter(drug => {
        if (stockFilter === 'good') return drug.stock > 10
        if (stockFilter === 'low') return drug.stock > 0 && drug.stock <= 10
        if (stockFilter === 'out') return drug.stock === 0
        return true
      })
    }
    
    setFilteredDrugs(result)
  }

  const getStockStatus = (stock) => {
    if (stock === 0) return 'Out of Stock'
    if (stock <= 10) return 'Low'
    return 'Good'
  }

  const getStockStatusClass = (stock) => {
    if (stock === 0) return 'stock-out'
    if (stock <= 10) return 'stock-low'
    return 'stock-good'
  }

  const handleEditDrug = (drug) => {
    setSelectedDrug(drug)
    setShowEditModal(true)
  }

  const handleDeleteDrug = async (drugId) => {
    if (!window.confirm('Are you sure you want to delete this drug?')) return
    
    const { error } = await supabase
      .from('drugs')
      .delete()
      .eq('id', drugId)
    
    if (!error) {
      fetchDrugs()
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Drug Inventory Management</h2>
        <Button variant="primary" onClick={() => setShowAddModal(true)}>
          <i className="fas fa-plus me-1"></i> Add New Drug
        </Button>
      </div>

      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <span>Drug List</span>
          <div className="d-flex">
            <Form.Control
              type="text"
              placeholder="Search drugs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="me-2"
              style={{ width: '200px' }}
            />
            <Form.Select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              style={{ width: '150px' }}
            >
              <option value="all">All Stock</option>
              <option value="good">Good Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </Form.Select>
          </div>
        </Card.Header>
        <Card.Body>
          <Table hover>
            <thead>
              <tr>
                <th>Drug Name</th>
                <th>Stock</th>
                <th>Unit Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrugs.map(drug => (
                <tr key={drug.id}>
                  <td>{drug.name}</td>
                  <td>{drug.stock}</td>
                  <td>Rs.{drug.unit_price.toFixed(2)}</td>
                  <td className={getStockStatusClass(drug.stock)}>
                    {getStockStatus(drug.stock)}
                  </td>
                  <td>
                    <Button 
                      variant="outline-primary" 
                      size="sm" 
                      className="me-1"
                      onClick={() => handleEditDrug(drug)}
                    >
                      <i className="fas fa-edit"></i>
                    </Button>
                    <Button 
                      variant="outline-danger" 
                      size="sm"
                      onClick={() => handleDeleteDrug(drug.id)}
                    >
                      <i className="fas fa-trash"></i>
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredDrugs.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center">No drugs found</td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <AddDrugModal 
        show={showAddModal} 
        handleClose={() => setShowAddModal(false)} 
        onDrugAdded={fetchDrugs}
      />
      
      <EditDrugModal 
        show={showEditModal} 
        handleClose={() => setShowEditModal(false)} 
        drug={selectedDrug}
        onDrugUpdated={fetchDrugs}
      />
    </div>
  )
}

export default DrugManagement
