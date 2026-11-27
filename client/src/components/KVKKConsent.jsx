import { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from '@chakra-ui/react';

const KVKKConsent = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Check if user has already consented
    const hasConsented = localStorage.getItem('kvkk_consent');
    if (!hasConsented) {
      setIsOpen(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('kvkk_consent', JSON.stringify({
      accepted: true,
      timestamp: new Date().toISOString(),
      version: '1.0'
    }));
    setIsOpen(false);
  };

  const handleReject = () => {
    // User rejects - redirect to info page or close the site
    alert('NoneSocial hizmetini kullanmak için kişisel veri işleme koşullarını kabul etmelisiniz.');
    // Optional: redirect away or close tab
    // window.location.href = 'https://google.com';
  };

  return (
    <Modal.Root open={isOpen} onOpenChange={() => {}}>
      <Modal.Content
        style={{
          maxWidth: '600px',
          maxHeight: '80vh',
          overflow: 'auto'
        }}
      >
        <Modal.Header>
          <Modal.Title>🔒 Kişisel Verilerin Korunması</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div style={{ lineHeight: '1.6', fontSize: '14px' }}>
            <p style={{ marginBottom: '16px' }}>
              <strong>NoneSocial</strong> olarak, anonim video sohbet hizmeti sunmak için 
              bazı kişisel verilerinizi işlemekteyiz.
            </p>

            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>
              Toplanan Veriler:
            </h3>
            <ul style={{ marginBottom: '16px', paddingLeft: '20px' }}>
              <li>IP Adresi (şifreli) - Güvenlik ve kötüye kullanımı önleme</li>
              <li>Konum (şehir seviyesi) - Eşleştirme optimizasyonu</li>
              <li>Tarayıcı bilgisi - Teknik destek</li>
              <li>Kullanım istatistikleri - Hizmet iyileştirme</li>
            </ul>

            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>
              Veri Saklama:
            </h3>
            <ul style={{ marginBottom: '16px', paddingLeft: '20px' }}>
              <li>IP adresi: 6 ay (şifreli)</li>
              <li>Oturum verileri: Oturum süresi</li>
              <li>Şikayet kayıtları: 1 yıl</li>
            </ul>

            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }}>
              Haklarınız (KVKK):
            </h3>
            <ul style={{ marginBottom: '16px', paddingLeft: '20px' }}>
              <li>Verilerinizin işlenip işlenmediğini öğrenme</li>
              <li>Verilerinizi görüntüleme ve düzeltme</li>
              <li>Verilerinizin silinmesini talep etme</li>
              <li>İtiraz etme hakkı</li>
            </ul>

            <p style={{ marginBottom: '16px', fontSize: '13px', color: '#666' }}>
              Detaylı bilgi için{' '}
              <a 
                href="/kvkk-aydinlatma-metni" 
                target="_blank" 
                style={{ color: '#667eea', textDecoration: 'underline' }}
              >
                Aydınlatma Metni
              </a>
              'ni inceleyebilirsiniz.
            </p>

            <p style={{ fontSize: '13px', fontStyle: 'italic', color: '#888' }}>
              Bu hizmeti kullanarak yukarıdaki koşulları kabul etmiş sayılırsınız.
            </p>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <Button
              variant="outline"
              onClick={handleReject}
              style={{ minWidth: '100px' }}
            >
              Reddet
            </Button>
            <Button
              colorScheme="blue"
              onClick={handleAccept}
              style={{ minWidth: '100px' }}
            >
              Kabul Ediyorum
            </Button>
          </div>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
};

export default KVKKConsent;
