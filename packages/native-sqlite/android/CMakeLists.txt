cmake_minimum_required(VERSION 3.22)
project(ActualSqlite C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# SQLITE_SOURCE_DIR is passed in by build.gradle: the SQLite that
# better-sqlite3 ships, so phones run the same version as the desktop app
add_library(actual_sqlite3 STATIC ${SQLITE_SOURCE_DIR}/sqlite3.c)
target_include_directories(actual_sqlite3 PUBLIC ${SQLITE_SOURCE_DIR})
set_target_properties(actual_sqlite3 PROPERTIES
  POSITION_INDEPENDENT_CODE ON
  C_VISIBILITY_PRESET hidden
)
target_compile_options(actual_sqlite3 PRIVATE -O2 -w)
target_compile_definitions(actual_sqlite3 PRIVATE
  SQLITE_THREADSAFE=1
  SQLITE_DEFAULT_FOREIGN_KEYS=1
  SQLITE_DEFAULT_MEMSTATUS=0
  SQLITE_ENABLE_MATH_FUNCTIONS
  SQLITE_LIKE_DOESNT_MATCH_BLOBS
  SQLITE_OMIT_DEPRECATED
  SQLITE_OMIT_LOAD_EXTENSION
  SQLITE_OMIT_SHARED_CACHE
  SQLITE_TEMP_STORE=2
  SQLITE_USE_URI=0
  HAVE_USLEEP=1
)

add_library(ActualSqlite SHARED
  src/main/cpp/cpp-adapter.cpp
  ../cpp/Connection.cpp
  ../cpp/HybridSqliteDatabase.cpp
  ../cpp/HybridSqliteDriver.cpp
  ../cpp/HybridSqliteStatement.cpp
)
target_include_directories(ActualSqlite PRIVATE ../cpp)

include("${CMAKE_SOURCE_DIR}/../nitrogen/generated/android/ActualSqlite+autolinking.cmake")

target_link_libraries(ActualSqlite actual_sqlite3)
