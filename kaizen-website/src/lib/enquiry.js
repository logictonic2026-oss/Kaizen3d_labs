import { supabase } from '../supabase'

export const ENQUIRY_MAX_IMAGES = 5
export const ENQUIRY_MAX_IMAGE_BYTES = 5 * 1024 * 1024 // keep in step with the enquiry-files bucket limit
export const ENQUIRY_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const ENQUIRY_BUCKET = 'enquiry-files' // private: only the admin can open these files

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

/** Splits chosen files into accepted ones and the names of those refused (wrong type or over 5 MB). */
export function pickEnquiryImages(files, alreadyChosen) {
  const accepted = []
  const wrongType = []
  const tooBig = []
  for (const file of Array.from(files)) {
    if (!ENQUIRY_IMAGE_TYPES.includes(file.type)) wrongType.push(file.name)
    else if (file.size > ENQUIRY_MAX_IMAGE_BYTES) tooBig.push(file.name)
    else accepted.push(file)
  }
  return { accepted: accepted.slice(0, Math.max(0, ENQUIRY_MAX_IMAGES - alreadyChosen)), wrongType, tooBig }
}

/** Message for refused files, or '' when all were accepted. */
export function refusedImagesMessage({ wrongType, tooBig }) {
  const parts = []
  if (tooBig.length) parts.push(`${tooBig.join(', ')} ${tooBig.length > 1 ? 'are' : 'is'} over 5 MB`)
  if (wrongType.length) parts.push(`${wrongType.join(', ')} ${wrongType.length > 1 ? 'are not' : 'is not a'} PNG, JPG or WEBP`)
  return parts.length ? `Not added: ${parts.join('; ')}.` : ''
}

// Uploads the files to the private bucket and returns [{ path, name, type, size }].
async function storeImages(files) {
  const stored = []
  for (const file of files) {
    if (!ENQUIRY_IMAGE_TYPES.includes(file.type) || file.size > ENQUIRY_MAX_IMAGE_BYTES) {
      throw new Error(`${file.name} must be a PNG, JPG or WEBP image of 5 MB or less.`)
    }
    const path = `enquiries/${crypto.randomUUID()}.${EXT[file.type]}`
    const { error } = await supabase.storage.from(ENQUIRY_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw new Error(`We could not upload ${file.name}.`)
    stored.push({ path, name: file.name, type: file.type, size: file.size })
  }
  return stored
}

/**
 * Records an enquiry, then notifies the team.
 * 1. Images go to private storage.  2. The enquiry row (with the image paths) is saved.
 * 3. The email is only a notification: if it fails, nothing is lost, the admin
 *    Requests page shows everything.
 * fields: { name, companyName, email, phone, address, city, pincode, country, description }
 * extra:  label/value pairs added to the email, e.g. { Quantity: '200' }
 */
export async function sendEnquiry({ requestType, subject, fields, extra = {}, images = [] }) {
  const stored = await storeImages(images)

  const { error } = await supabase.from('design_enquiries').insert([{
    request_type: requestType,
    name:         fields.name,
    company_name: fields.companyName,
    email:        fields.email,
    phone:        fields.phone,
    address:      fields.address,
    city:         fields.city,
    pincode:      fields.pincode,
    country:      fields.country,
    description:  fields.description,
    images:       stored,
  }])
  if (error) throw error

  const web3Key = import.meta.env.VITE_WEB3FORMS_KEY
  if (!web3Key) return
  const formData = new FormData()
  formData.append('access_key', web3Key)
  formData.append('subject', subject)
  formData.append('from_name', 'Kaizen 3D Labs')
  formData.append('Request Type', requestType)
  formData.append('Name', fields.name)
  formData.append('Company Name', fields.companyName || 'N/A')
  formData.append('Email', fields.email)
  formData.append('Phone', fields.phone)
  for (const [label, value] of Object.entries(extra)) formData.append(label, value || 'N/A')
  formData.append('Address', fields.address || 'N/A')
  formData.append('City', fields.city || 'N/A')
  formData.append('Pincode', fields.pincode || 'N/A')
  formData.append('Country', fields.country || 'N/A')
  formData.append('Description', fields.description || 'No description provided.')
  formData.append('Reference Images', stored.length
    ? `${stored.length} image${stored.length > 1 ? 's' : ''} saved. View them in admin: ${window.location.origin}/admin/requests`
    : 'None')
  // The enquiry is already saved; a failed email must not show the customer an error.
  await fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData })
    .then(response => { if (!response.ok) console.error('Email notification failed:', response.status) })
    .catch(e => console.error('Email notification failed:', e))
}
