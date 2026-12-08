import { Button } from '../../../../shared/ui/Button'
import { Card } from '../../../../shared/ui/Card'
import { StatusBadge } from '../../../../shared/ui/StatusBadge'
import type { ClientContact, ClientDetails } from '../../domain/client'
import styles from '../ClientsPage.module.css'

type Props = {
  client: ClientDetails
  active?: boolean
  onEdit: () => void
  onAddContact: () => void
  onEditContact: (contact: ClientContact) => void
  onChangeStatus?: () => void
}

export function ClientDetailsCard({ client, active, onEdit, onAddContact, onEditContact, onChangeStatus }: Props) {
  return <Card
    title={client.name}
    headingLevel={2}
    density="comfortable"
    status={active !== undefined && <StatusBadge label={active ? 'Ativo' : 'Inativo'} tone={active ? 'success' : 'neutral'} />}
    actions={<>
      <Button size="small" variant="outline" onClick={onEdit}>Editar cliente</Button>
      {onChangeStatus && <Button size="small" variant="secondary" onClick={onChangeStatus}>
        {active === false ? 'Reativar cliente' : 'Desativar cliente'}
      </Button>}
    </>}
  >
    <dl className={styles.detailsGrid}>
      <div><dt>Identificador</dt><dd>{client.id}</dd></div>
      {client.internalCode && <div><dt>Código interno</dt><dd>{client.internalCode}</dd></div>}
      <div><dt>NIF</dt><dd>{client.taxNumber || 'Não indicado'}</dd></div>
      <div><dt>Email</dt><dd>{client.email || 'Não indicado'}</dd></div>
      <div><dt>Telefone</dt><dd>{client.phone || 'Não indicado'}</dd></div>
      <div><dt>Morada de faturação</dt><dd>{client.billingAddress || 'Não indicada'}</dd></div>
    </dl>
    <section className={styles.contacts} aria-labelledby="client-contacts-heading">
      <div className={styles.sectionHeading}>
        <h3 id="client-contacts-heading">Contactos adicionais</h3>
        <Button size="small" variant="outline" onClick={onAddContact}>Adicionar contacto</Button>
      </div>
      {client.contacts.length === 0 ? <p>Sem contactos adicionais.</p> : <ul>
        {client.contacts.map(contact => <li key={contact.id}>
          <div className={styles.contactIdentity}>
            <strong>{contact.name}</strong>
            <span>{contact.kind === 'TECNICO' ? 'Técnico' : 'Administrativo'}</span>
          </div>
          <div className={styles.contactChannels}>
            {contact.email && <span>{contact.email}</span>}
            {contact.phone && <span>{contact.phone}</span>}
          </div>
          <Button size="small" variant="outline" onClick={() => onEditContact(contact)} aria-label={`Editar contacto ${contact.name}`}>Editar</Button>
        </li>)}
      </ul>}
    </section>
  </Card>
}
