import { useState, useEffect } from 'react'
import { Row, Col, Card, Table, Button } from 'react-bootstrap'
import { supabase } from '../supabase'

const Dashboard = () => {
  const [recentPatients, setRecentPatients] = useState([])
  const [stockCounts, setStockCounts] = useState({ good: 0, low: 0, out: 0 })

  useEffect(() => {
    fetchRecentPatients()
    fetchStockCounts()
  }, [])

  const fetchRecentPatients = async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5)
    
    if (!error) {
      setRecentPatients(data)
    }
  }

  const fetchStockCounts = async () => {
    const { data, error } = await supabase.from('drugs').select('stock')
    
    if (!error) {
      const good = data.filter(d => d.stock > 10).length
      const low = data.filter(d => d.stock > 0 && d.stock <= 10).length
      const out = data.filter(d => d.stock === 0).length
      
      setStockCounts({ good, low, out })
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Dashboard</h2>
        <Button variant="primary">
          <i className="fas fa-plus me-1"></i> New Patient
        </Button>
      </div>

      <Row>
        <Col md={8}>
          <Card>
            <Card.Header>Recent Patients</Card.Header>
            <Card.Body>
              <Table hover>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map(patient => (
                    <tr key={patient.id}>
                      <td>{patient.name}</td>
                      <td>{patient.age}</td>
                      <td>{patient.gender}</td>
                      <td>{new Date(patient.created_at).toLocaleDateString()}</td>
                      <td>
                        <Button variant="outline-primary" size="sm">
                          <i className="fas fa-eye"></i>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {recentPatients.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center">No recent patients</td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4}>
          <Card>
            <Card.Header>Drug Stock Status</Card.Header>
            <Card.Body>
              <div className="mb-3">
                <span className="stock-good"><i className="fas fa-circle"></i> Good Stock: </span>
                <span>{stockCounts.good}</span>
              </div>
              <div className="mb-3">
                <span className="stock-low"><i className="fas fa-circle"></i> Low Stock: </span>
                <span>{stockCounts.low}</span>
              </div>
              <div>
                <span className="stock-out"><i className="fas fa-circle"></i> Out of Stock: </span>
                <span>{stockCounts.out}</span>
              </div>
            </Card.Body>
          </Card>
          
          <Card className="mt-4">
            <Card.Header>Quick Actions</Card.Header>
            <Card.Body>
              <Button variant="outline-primary" className="w-100 mb-2">
                <i className="fas fa-pills me-1"></i> Add New Drug
              </Button>
              <Button variant="outline-primary" className="w-100 mb-2">
                <i className="fas fa-list me-1"></i> View All Drugs
              </Button>
              <Button variant="outline-primary" className="w-100">
                <i className="fas fa-file-export me-1"></i> Export Data
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard