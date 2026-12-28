#include "HybridSqliteDriver.hpp"

#include "Connection.hpp"
#include "HybridSqliteDatabase.hpp"

namespace margelo::nitro::actualbudget::sqlite {

std::shared_ptr<HybridSqliteDatabaseSpec>
HybridSqliteDriver::open(const std::string& path) {
  return std::make_shared<HybridSqliteDatabase>(
      std::make_shared<Connection>(path));
}

} // namespace margelo::nitro::actualbudget::sqlite
