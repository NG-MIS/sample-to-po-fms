import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { useAuth } from './lib/auth.jsx'
import { MASTERS } from './lib/masters.js'
import SignIn, { NoAccess, SetPassword } from './pages/SignIn.jsx'
import NumberingPage from './pages/NumberingPage.jsx'
import SheetCopyPage from './pages/SheetCopyPage.jsx'
import StatusSymbolsPage from './pages/StatusSymbolsPage.jsx'
import ProcessLogPage from './pages/ProcessLogPage.jsx'
import ProcessRemarksPage from './pages/ProcessRemarksPage.jsx'
import SamplesPage from './pages/SamplesPage.jsx'
import CadPage from './pages/CadPage.jsx'
import MaterialsPage from './pages/MaterialsPage.jsx'
import PurchaseOrdersPage from './pages/PurchaseOrdersPage.jsx'
import FollowupsPage from './pages/FollowupsPage.jsx'
import ReceivingPage from './pages/ReceivingPage.jsx'
import MastersPage from './pages/MastersPage.jsx'
import SizeRatiosPage from './pages/SizeRatiosPage.jsx'
import WishlistPage from './pages/WishlistPage.jsx'
import PrimaryAccessoriesPage from './pages/PrimaryAccessoriesPage.jsx'
import SimpleListPage from './pages/SimpleListPage.jsx'
import { tidyWhatsapp } from './lib/poMessage.js'
import UsersPage from './pages/UsersPage.jsx'

// A fabric vendor is a name plus a code; the sample screens show the code.
const VENDOR_CODE = { key: 'code', label: 'Vendor code', header: 'VENDOR CODE', optional: true, hint: 'Optional. Shown in place of the vendor name; with no code, the full name is shown.' }

const ACCESSORY_VENDOR_CODE = { ...VENDOR_CODE }
const VENDOR_WHATSAPP = {
  key: 'whatsapp',
  label: 'WhatsApp number',
  header: 'WHATSAPP NUMBER',
  hint: 'Optional. A PO can then be sent to the vendor on WhatsApp directly.',
  tidy: tidyWhatsapp,
}

// A process vendor: where the work is done, and which processes the vendor does.
const VENDOR_PLACE = {
  key: 'place',
  label: 'In-house or out-house',
  header: 'IN-HOUSE / OUT-HOUSE',
  optional: true,
  options: [
    { value: 'inhouse', label: 'In-house', word: 'In-house' },
    { value: 'outhouse', label: 'Out-house', word: 'Out-house' },
  ],
}
const VENDOR_PROCESSES = {
  key: 'process_ids',
  table: 'processes',
  label: 'Processes',
  header: 'PROCESSES',
  hint: 'Tick what this vendor does. On sending a sample, the vendor is offered only for these. With nothing ticked, the vendor is offered for every process.',
}

// Reference pictures live with the other sample pictures.
const REFERENCE_PICTURE = { bucket: 'samples', folder: 'reference' }
const REFERENCE_PIECE = {
  key: 'piece_type',
  label: 'Physical piece',
  header: 'PHYSICAL PIECE',
  options: [
    { value: 'physical', label: 'Physical piece present', word: 'Physical' },
    { value: 'concept', label: 'Concept only', word: 'Concept' },
  ],
}

// How many samples use each Mumbai sample as a reference, counted over every sample.
const REFERENCE_USE = { rpc: 'mumbai_sample_use', header: 'TIMES USED', label: 'Samples that use' }

const MastersLayout = () => (
  <MastersPage>
    <Outlet />
  </MastersPage>
)

export default function App() {
  const { session, profile, loading, recovery, finishRecovery, signOut } = useAuth()

  if (loading) return <div className="splash">Loading…</div>
  if (recovery && session) return <SetPassword onDone={finishRecovery} />
  if (!session) return <SignIn />
  if (!profile) return <NoAccess onSignOut={signOut} />

  return (
    <Layout>
      <Routes>
        <Route path="/samples" element={<SamplesPage />} />
        <Route path="/process-log" element={<ProcessLogPage />} />
        <Route path="/process-remarks" element={<ProcessRemarksPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/cad" element={<CadPage />} />
        <Route path="/materials" element={<MaterialsPage />} />
        <Route path="/fabric-pos" element={<PurchaseOrdersPage key="fabric" family="fabric" />} />
        <Route path="/accessory-pos" element={<PurchaseOrdersPage key="accessory" family="accessory" />} />
        <Route path="/purchase-orders" element={<Navigate to="/fabric-pos" replace />} />
        <Route path="/fabric-receiving" element={<ReceivingPage key="fabric" kind="fabric" />} />
        <Route path="/accessory-receiving" element={<ReceivingPage key="accessory" kind="accessory" />} />
        <Route path="/follow-ups" element={<FollowupsPage />} />
        {/* Every master is a tab of the one Masters screen */}
        <Route path="/masters" element={<Navigate to={MASTERS[0].path} replace />} />
        <Route element={<MastersLayout />}>
          <Route path="/numbering" element={<NumberingPage />} />
          <Route path="/sheet-copy" element={<SheetCopyPage />} />
          <Route
            path="/wash-types"
            element={<SimpleListPage key="wash-types" table="wash_types" title="Wash types" singular="wash type" />}
          />
          <Route
            path="/processes"
            element={<SimpleListPage key="processes" table="processes" title="Processes" singular="process" />}
          />
          <Route
            path="/vendors"
            element={<SimpleListPage key="vendors" table="vendors" title="Vendors" singular="vendor" choice={VENDOR_PLACE} picks={VENDOR_PROCESSES} />}
          />
          <Route
            path="/components"
            element={<SimpleListPage key="components" table="components" title="Components" singular="component" />}
          />
          <Route
            path="/product-types"
            element={
              <SimpleListPage key="product-types" table="product_types" title="Product types" singular="product type" />
            }
          />
          <Route
            path="/collections"
            element={<SimpleListPage key="collections" table="collections" title="Collections" singular="collection" />}
          />
          <Route
            path="/references"
            element={
              <SimpleListPage
                key="references"
                table="sample_reference_options"
                title="Mumbai samples"
                singular="Mumbai sample"
                picture={REFERENCE_PICTURE}
                choice={REFERENCE_PIECE}
                usage={REFERENCE_USE}
              />
            }
          />
          <Route
            path="/fabrics"
            element={<SimpleListPage key="fabrics" table="fabrics" title="Fabrics" singular="fabric" />}
          />
          <Route
            path="/fabric-vendors"
            element={
              <SimpleListPage
                key="fabric-vendors"
                table="fabric_vendors"
                title="Fabric vendors"
                singular="fabric vendor"
                nameLabel="Vendor name"
                nameHeader="VENDOR NAME"
                extra={VENDOR_CODE}
                optional={VENDOR_WHATSAPP}
              />
            }
          />
          <Route path="/colours" element={<SimpleListPage key="colours" table="colours" title="Colours" singular="colour" />} />
          <Route
            path="/cad-particulars"
            element={<SimpleListPage key="cad-particulars" table="cad_particulars" title="CAD particulars" singular="particular" />}
          />
          <Route path="/sizes" element={<SizeRatiosPage />} />
          <Route path="/symbols" element={<StatusSymbolsPage />} />
          <Route path="/primary-accessories" element={<PrimaryAccessoriesPage />} />
          <Route
            path="/accessories"
            element={<SimpleListPage key="accessories" table="accessories" title="Accessories" singular="accessory" />}
          />
          <Route
            path="/accessory-vendors"
            element={
              <SimpleListPage
                key="accessory-vendors"
                table="accessory_vendors"
                title="Accessory vendors"
                singular="accessory vendor"
                nameLabel="Vendor name"
                nameHeader="VENDOR NAME"
                extra={ACCESSORY_VENDOR_CODE}
                optional={VENDOR_WHATSAPP}
              />
            }
          />
          <Route path="/tags" element={<SimpleListPage key="tags" table="tags" title="Tags" singular="tag" hash />} />
          <Route path="/users" element={<UsersPage />} />
          <Route
            path="/departments"
            element={<SimpleListPage key="departments" table="departments" title="Departments" singular="department" />}
          />
          <Route
            path="/designations"
            element={<SimpleListPage key="designations" table="designations" title="Designations" singular="designation" />}
          />
          <Route path="/roles" element={<SimpleListPage key="roles" table="roles" title="Roles" singular="role" />} />
        </Route>
        <Route path="*" element={<Navigate to="/samples" replace />} />
      </Routes>
    </Layout>
  )
}
