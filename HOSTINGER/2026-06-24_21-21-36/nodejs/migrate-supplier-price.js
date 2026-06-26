const db = require('./database');

async function migrateSupplierPrice() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔄 Adicionando campo Preço de Fornecedor...');
    
    // Helper to add column if not exists
    const addColumn = async (colName, colDef) => {
        try {
            await connection.query(`ALTER TABLE products ADD COLUMN ${colName} ${colDef}`);
            console.log(`✅ Coluna ${colName} adicionada.`);
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log(`ℹ️ Coluna ${colName} já existe.`);
            } else {
                throw error;
            }
        }
    };

    await addColumn('supplier_price', 'DECIMAL(10, 2) NULL COMMENT "Preço de Custo/Fornecedor"');

    console.log('✅ Migração de Preço de Fornecedor concluída!');
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateSupplierPrice();
