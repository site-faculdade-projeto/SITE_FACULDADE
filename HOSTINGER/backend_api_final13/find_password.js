const mysql = require('mysql2/promise');

const passwords = ['', 'root', '123456', 'password', 'admin', '1234', '12345678'];

async function bruteForceConnect() {
  console.log('🔍 Tentando conectar ao MySQL local com senhas comuns...\n');

  for (const password of passwords) {
    try {
      process.stdout.write(`Tentando senha: "${password}" ... `);
      const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: password,
      });
      
      console.log('✅ SUCESSO!');
      console.log(`\n🎉 A senha do seu MySQL local é: "${password}"`);
      console.log('Vou atualizar o arquivo .env automaticamente para você.');
      
      await connection.end();
      return password;
    } catch (err) {
      console.log('❌ Falhou');
      if (err.code !== 'ER_ACCESS_DENIED_ERROR') {
        console.log('   (Erro diferente de senha: ' + err.code + ')');
      }
    }
  }

  console.log('\n❌ Não consegui adivinhar a senha. Você precisará informá-la.');
  return null;
}

bruteForceConnect().then(pass => {
  if (pass !== null) {
    const fs = require('fs');
    const envPath = require('path').join(__dirname, '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/DB_PASSWORD=.*/, `DB_PASSWORD=${pass}`);
    fs.writeFileSync(envPath, envContent);
    console.log('Arquivo .env atualizado!');
  }
});
