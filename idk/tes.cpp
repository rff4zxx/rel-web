#include <iostream>
using namespace std;
int main() {

    string username, ask;
    int password;

    cout << "Debian GNU/Linux 13 (trixie) debian-13 tty1 \n";
    cout << endl;
do {
    cout << "Debian-13 login: ";
    cin >> username;
    cout << "Password: ";
    cin >> password;

    if (username == "rel" && password == 112) {
        cout << "Linux Debian-13 15.8.9-arm64" << endl;
        cout << endl;
        cout << "The programs included with the Debian GNU/Linux system are free software; the exact distribution terms for each program are described in the individual files in /usr/share/doc/*/copyright." << endl;
        cout << endl;
        cout << "Debian GNU/Linux comes with ABSOLUTELY NO WARRANTY, to the extent permitted by applicable law." << endl;
    do {
        cout << "\033[3 q";
        cout << "rel-debian:~$ ";
        cin >> ask;

        //main system
        if (ask == "test" || ask == "tes" || ask == "Test" || ask == "Tes" || ask == "TEST" || ask == "TES") {
            cout << "Linux Debian-13 15.8.9-arm64" << endl;
            cout << endl;
        } 
        else if (ask == "help") {
            cout << "Commands: test, tes, help" << endl;
            cout << endl;
        }
        else if (ask == "clear") {
            system("clear");
        }
        else if (ask == "exit" || ask== "quit") {
            cout << "\033[0 q"; // Kembalikan kursor ke default
            cout << "bye!" << endl;
            cout << endl;
            break;
        }
    
        //main
        else if (ask == "fastfetch") {
            system("fastfetch");
        }
        else if (ask == "cmatrix") {
            system("cmatrix");
        }
        else if (ask == "ping") {
            system("ping");
        }

        //end main
        else {
            cout << "Command not found!" << endl;
            cout << endl;
        }
    } while (ask != "exit" && ask != "quit");
    } else {
        cout << "Login incorrect!" << endl;
        cout << endl;
    }

} while (username != "rel" || password != 112);
}