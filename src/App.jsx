import { useState } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import DrugManagement from './components/DrugManagement'
import PatientManagement from './components/PatientManagement'
import Reports from './components/Reports'
import Settings from './components/Settings'
import 'bootstrap/dist/css/bootstrap.min.css'
import './App.css'

function App() {
  const [activeSection, setActiveSection] = useState('dashboard')

  const renderSection = () => {
    switch(activeSection) {
      case 'dashboard':
        return <Dashboard />
      case 'drugs':
        return <DrugManagement />
      case 'patients':
        return <PatientManagement />
      case 'reports':
        return <Reports />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="App">
      <Navbar />
      <Container fluid>
        <Row>
          <Col md={2} className="sidebar-container">
            <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} />
          </Col>
          <Col md={10} className="main-content">
            {renderSection()}
          </Col>
        </Row>
      </Container>
    </div>
  )
}

export default App