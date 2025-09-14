import { Nav } from 'react-bootstrap'

const Sidebar = ({ activeSection, setActiveSection }) => {
  return (
    <Nav className="flex-column sidebar">
      <Nav.Link 
        className={activeSection === 'dashboard' ? 'active' : ''} 
        onClick={() => setActiveSection('dashboard')}
      >
        <i className="fas fa-tachometer-alt"></i>
        <span>Dashboard</span>
      </Nav.Link>
      <Nav.Link 
        className={activeSection === 'drugs' ? 'active' : ''} 
        onClick={() => setActiveSection('drugs')}
      >
        <i className="fas fa-pills"></i>
        <span>Drug Inventory</span>
      </Nav.Link>
      <Nav.Link 
        className={activeSection === 'patients' ? 'active' : ''} 
        onClick={() => setActiveSection('patients')}
      >
        <i className="fas fa-user-injured"></i>
        <span>Patients</span>
      </Nav.Link>
      <Nav.Link 
        className={activeSection === 'reports' ? 'active' : ''} 
        onClick={() => setActiveSection('reports')}
      >
        <i className="fas fa-file-medical"></i>
        <span>Reports</span>
      </Nav.Link>
      <Nav.Link 
        className={activeSection === 'settings' ? 'active' : ''} 
        onClick={() => setActiveSection('settings')}
      >
        <i className="fas fa-cog"></i>
        <span>Settings</span>
      </Nav.Link>
    </Nav>
  )
}

export default Sidebar